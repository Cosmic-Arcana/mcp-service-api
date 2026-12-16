import { Injectable } from '@nestjs/common';
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import type { CallToolResult, McpServer } from '@modelcontextprotocol/server';
import {
  authenticatedRpcEnvelope,
  exchangeOboToken,
  OBO_ACTOR_TOKEN_TYPE,
  requestAgentToken,
  OBO_SUBJECT_TOKEN_TYPE,
  OBO_TOKEN_EXCHANGE_GRANT,
  attachCorrelationMetadata,
  getCorrelationId,
  RpcCallError,
  toRpcCallError,
  type OboTokenExchangeRequest,
} from '@cosmic-arcana/sdk';
import {
  SpreadScope,
  TAROT_MESSAGE_PATTERNS,
  type GetTarotReadingRequestV1,
  type SpreadDetailsV1,
  RPC_CORRELATION_ID_METADATA_KEY,
} from '@cosmic-arcana/contracts';
import { z } from 'zod';
import { catchError, firstValueFrom, throwError, timeout } from 'rxjs';
import { getAgentContext } from '../../agent/agent-context.storage.js';

@Injectable()
export class ReadTarotReadingTool {
  register(server: McpServer): void {
    server.registerTool(
      'get_tarot_reading',
      {
        title: 'Get a saved tarot reading',
        description: 'Fetches one saved reading belonging to the current user.',
        inputSchema: { readingId: z.string().uuid() },
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      ({ readingId }) => this.handle(readingId),
    );
  }

  async handle(readingId: string): Promise<CallToolResult> {
    const context = getAgentContext();
    if (!context?.subjectToken) throw new Error('Authenticated user token is required');

    const identityBaseUrl = process.env.IDENTITY_BASE_URL?.replace(/\/$/, '');
    const clientId = process.env.MCP_OBO_CLIENT_ID;
    const clientSecret = process.env.MCP_OBO_CLIENT_SECRET;
    const tarotHost = process.env.TAROT_TCP_HOST;
    const tarotPort = Number(process.env.TAROT_TCP_PORT);
    const tarotAudience = process.env.TAROT_AUDIENCE;
    if (
      !identityBaseUrl ||
      !clientId ||
      !clientSecret ||
      !tarotHost ||
      !tarotPort ||
      !tarotAudience
    ) {
      throw new Error('Tarot OBO integration is not configured');
    }

    const tokenEndpoint = `${identityBaseUrl}/oauth2/token`;
    const correlationHeaders = getCorrelationId()
      ? { [RPC_CORRELATION_ID_METADATA_KEY]: getCorrelationId()! }
      : undefined;
    const agent = await requestAgentToken(
      tokenEndpoint,
      { clientId, clientSecret },
      { timeoutMs: 5_000, headers: correlationHeaders },
    );

    const exchangeRequest: OboTokenExchangeRequest = {
      grant_type: OBO_TOKEN_EXCHANGE_GRANT,
      subject_token_type: OBO_SUBJECT_TOKEN_TYPE,
      subject_token: context.subjectToken,
      actor_token: agent.access_token,
      actor_token_type: OBO_ACTOR_TOKEN_TYPE,
      audience: tarotAudience,
      scope: SpreadScope.READ,
    };
    const obo = await exchangeOboToken(tokenEndpoint, exchangeRequest, {
      timeoutMs: 5_000,
      maxAttempts: 3,
      headers: correlationHeaders,
    });

    const request: GetTarotReadingRequestV1 = { readingId };
    const reading = await this.sendReading(request, obo.access_token, tarotHost, tarotPort);
    return {
      content: [{ type: 'text', text: JSON.stringify(reading) }],
      structuredContent: reading,
    };
  }

  private async sendReading(
    request: GetTarotReadingRequestV1,
    accessToken: string,
    host: string,
    port: number,
  ): Promise<SpreadDetailsV1> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const client = ClientProxyFactory.create({
        transport: Transport.TCP,
        options: { host, port },
      });
      attachCorrelationMetadata(client);
      try {
        return await firstValueFrom(
          client
            .send<SpreadDetailsV1>(
              TAROT_MESSAGE_PATTERNS.getReading,
              authenticatedRpcEnvelope(request, accessToken),
            )
            .pipe(
              timeout(10_000),
              catchError((error: unknown) =>
                throwError(() => toRpcCallError(error, getCorrelationId() ?? undefined)),
              ),
            ),
        );
      } catch (error) {
        const cause: unknown = error instanceof RpcCallError ? error.originalError : error;
        if (attempt === 2 || !isTransientRpcFailure(cause)) throw error;
      } finally {
        await client.close();
      }
      await delay(100 * 2 ** attempt);
    }
    throw new Error('Tarot service is temporarily unavailable');
  }
}

const isTransientRpcFailure = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; name?: unknown; message?: unknown };
  return (
    ['ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'ENOTFOUND'].includes(String(record.code)) ||
    record.name === 'TimeoutError' ||
    record.message === 'Connection closed'
  );
};

const delay = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
