const { Annotation } = require('@langchain/langgraph');

const WorkflowStateAnnotation = Annotation.Root({
  workflowId: Annotation({ reducer: (_, next) => next, default: () => '' }),
  userId: Annotation({ reducer: (_, next) => next, default: () => '' }),
  rawIntent: Annotation({ reducer: (_, next) => next, default: () => '' }),
  userSettings: Annotation({ reducer: (_, next) => next, default: () => ({}) }),
  clarificationContext: Annotation({ reducer: (_, next) => next, default: () => ({}) }),
  parsedIntent: Annotation({ reducer: (_, next) => next, default: () => null }),
  aiMeta: Annotation({ reducer: (_, next) => next, default: () => null }),
  selectedAgents: Annotation({ reducer: (_, next) => next, default: () => [] }),
  agentResults: Annotation({ reducer: (_, next) => next, default: () => ({}) }),
  needsClarification: Annotation({ reducer: (_, next) => next, default: () => false }),
  status: Annotation({ reducer: (_, next) => next, default: () => 'Created' }),
  error: Annotation({ reducer: (_, next) => next, default: () => '' }),
});

module.exports = { WorkflowStateAnnotation };
