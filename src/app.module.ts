import { Module } from '@nestjs/common';
import { AUTH_GUARDS, AuthModule } from '@cosmic-arcana/sdk';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { McpModule } from './mcp/mcp.module.js';

@Module({
  imports: [
    AuthModule.forRoot({
      issuer: process.env.ISSUER_URL!,
      audiences: process.env.AUTH_AUDIENCES!.split(','),
    }),
    McpModule,
  ],
  controllers: [AppController],
  providers: [AppService, ...AUTH_GUARDS],
})
export class AppModule {}
