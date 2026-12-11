import {
  AssistantEffortSelector,
  AssistantModelSelector,
  browserLoadProgress,
  rememberEffort,
  rememberModel,
} from "@/features/assistant-chat";

import { AssistantComposerView } from "./assistant-composer-view";
import type { AssistantComposerProps } from "./assistant-composer-view";

export const AssistantComposer = ({
  model,
  serverModel,
  ...props
}: AssistantComposerProps) => (
  <AssistantComposerView
    {...props}
    modelControls={
      model && (
        <>
          <AssistantModelSelector
            cancelled={model.cancelled}
            disabled={props.streaming}
            loadingProgress={browserLoadProgress(model)}
            onSelect={rememberModel}
            selected={model.selected}
            serverModel={serverModel}
            webGpu={model.webGpu}
          />
          <AssistantEffortSelector
            disabled={props.streaming}
            effort={model.effort}
            efforts={model.efforts}
            onSelect={rememberEffort}
          />
        </>
      )
    }
  />
);
