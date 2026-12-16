import { Controller, Get, Sse } from '@nestjs/common';
import { Observable, interval, map, merge } from 'rxjs';
import {
  AgentScope,
  CurrentUser,
  RequireScopes,
  type AgentActivityFeedV1,
} from '@cosmic-arcana/sdk';
import { AgentActivityStore } from './agent-activity.store.js';

const HEARTBEAT_MS = 25_000;

/**
 * Read side of the agent's activity, consumed by the storefront dashboard.
 */
@Controller('agent-activity')
export class AgentActivityController {
  constructor(private readonly store: AgentActivityStore) {}

  @Get()
  @RequireScopes([AgentScope.READ])
  feed(@CurrentUser() userId: string): AgentActivityFeedV1 {
    return this.store.feed(userId);
  }

  @Sse('stream')
  @RequireScopes([AgentScope.READ])
  stream(@CurrentUser() user: string): Observable<MessageEvent> {
    const events = new Observable<MessageEvent>((subscriber) =>
      this.store.subscribe(user, (event) => subscriber.next({ data: event } as MessageEvent)),
    );
    // Proxies drop a stream that says nothing; the heartbeat keeps it open between tool calls.
    const heartbeat = interval(HEARTBEAT_MS).pipe(
      map(() => ({ data: { heartbeat: new Date().toISOString() } }) as MessageEvent),
    );

    return merge(events, heartbeat);
  }
}
