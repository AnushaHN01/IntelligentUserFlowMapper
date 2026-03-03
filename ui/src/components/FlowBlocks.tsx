import React, { useMemo } from 'react';
import type { CrawlResponse } from '../state/types';

interface FlowBlocksProps {
  response: CrawlResponse;
}

const FlowBlocksComponent: React.FC<FlowBlocksProps> = ({ response }) => {
  const flows = useMemo(() => response.flows ?? [], [response.flows]);

  if (!flows.length) {
    return (
      <p className="muted-text">
        No user flows could be extracted. All pages were classified as global navigation.
      </p>
    );
  }

  return (
    <div className="flows-container">
      {flows.map((flow) => (
        <div key={flow.id} className="flow-row">
          {flow.steps.map((step, index) => (
            <React.Fragment key={step.node_id}>
              <div className="flow-block">
                <span className="flow-block-label">{step.title || step.url}</span>
                {step.is_global_nav && (
                  <span className="flow-block-badge">nav</span>
                )}
              </div>
              {index < flow.steps.length - 1 && <span className="flow-arrow">→</span>}
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
  );
};

export default React.memo(FlowBlocksComponent);