import { Module } from '@nestjs/common';
import { ReadingHistoryPort } from './reading-history.port.js';
import { MockReadingHistoryAdapter } from './mock-reading-history.adapter.js';

@Module({
  providers: [{ provide: ReadingHistoryPort, useClass: MockReadingHistoryAdapter }],
  exports: [ReadingHistoryPort],
})
export class ReadingsModule {}
