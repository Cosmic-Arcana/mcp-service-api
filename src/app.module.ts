import { Module } from '@nestjs/common';
import { AUTH_GUARDS, AuthModule } from '@cosmic-arcana/sdk';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AgentModule } from './agent/agent.module';
import { McpModule } from './mcp/mcp.module';

@Module({
  imports: [
    AuthModule.forRoot({
      issuer: process.env.ISSUER_URL!,
      audiences: process.env.AUTH_AUDIENCES!.split(','),
    }),
    AgentModule,
    McpModule,
  ],
  controllers: [AppController],
  providers: [AppService, ...AUTH_GUARDS],
})
export class AppModule {}
