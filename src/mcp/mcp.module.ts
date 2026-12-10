import { Module } from '@nestjs/common';
import { ReadingsModule } from '../readings/readings.module';
import { McpController } from './mcp.controller';
import { McpServerFactory } from './mcp-server.factory';
import { McpService } from './mcp.service';
import { RejectedToolCalls } from './rejected-tool-calls';
import { PreviousReadingsTool } from './tools/previous-readings.tool';
import { ReadTarotReadingTool } from './tools/read-tarot-reading.tool';

@Module({
  imports: [ReadingsModule],
  controllers: [McpController],
  providers: [
    McpServerFactory,
    McpService,
    PreviousReadingsTool,
    ReadTarotReadingTool,
    RejectedToolCalls,
  ],
  exports: [McpService],
})
export class McpModule {}
