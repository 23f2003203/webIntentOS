import React from 'react';
import WorkflowStep from './WorkflowStep';
import AgentStatusBadge from './AgentStatusBadge';

export default function WorkflowTimeline({ workflow }) {
  if (!workflow) return null;

  return (
    <div className="os-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#F1F5F9]">
        <div>
          <p className="micro-label">Execution Pipeline</p>
          <h3 className="text-sm font-semibold text-[#172033] mt-0.5">{workflow.name}</h3>
        </div>
        <AgentStatusBadge status={workflow.status} />
      </div>

      <div className="mt-4">
        {(workflow.steps || []).map((step, idx) => (
          <WorkflowStep
            key={`${step.stepId}_${idx}`}
            step={step}
            isLast={idx === workflow.steps.length - 1}
          />
        ))}
      </div>
    </div>
  );
}
