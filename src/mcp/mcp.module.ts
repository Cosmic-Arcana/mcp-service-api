import { Module } from '@nestjs/common';
import { ReadingsModule } from '../readings/readings.module.js';
import { McpController } from './mcp.controller.js';
import { McpServerFactory } from './mcp-server.factory.js';
import { McpService } from './mcp.service.js';
import { RejectedToolCalls } from './rejected-tool-calls.js';
import { PreviousReadingsTool } from './tools/previous-readings.tool.js';
import { ReadTarotReadingTool } from './tools/read-tarot-reading.tool.js';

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
