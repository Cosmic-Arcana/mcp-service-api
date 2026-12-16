import { Global, Module } from '@nestjs/common';
import { AgentActivityController } from './agent-activity.controller.js';
import { AgentActivityRecorder } from './agent-activity.recorder.js';
import { AgentActivityStore } from './agent-activity.store.js';
import { AgentIdentityPort } from './agent-identity.port.js';
import { InMemoryAgentActivityStore } from './in-memory-agent-activity.store.js';
import { OboTokenIdentityAdapter } from './obo-token-identity.adapter.js';

@Global()
@Module({
  controllers: [AgentActivityController],
  providers: [
    AgentActivityRecorder,
    { provide: AgentActivityStore, useClass: InMemoryAgentActivityStore },
    { provide: AgentIdentityPort, useClass: OboTokenIdentityAdapter },
  ],
  exports: [AgentActivityRecorder, AgentActivityStore, AgentIdentityPort],
})
export class AgentModule {}
