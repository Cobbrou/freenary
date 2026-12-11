import { Button } from "@freenary/ui/components/button";
import { useRef } from "react";

import preview from "#.storybook/preview";
import { AiUpdateScope } from "@/shared/ui/ai-update-scope";
import type { AiUpdateScopeHandle } from "@/shared/ui/ai-update-scope";

const UpdatedRegion = ({ size }: { size?: "region" | "element" }) => {
  const scope = useRef<AiUpdateScopeHandle>(null);

  return (
    <div className="flex w-96 flex-col gap-3">
      <AiUpdateScope ref={scope} size={size}>
        <div className="rounded-lg border p-4 text-sm">
          The assistant moved 12 transactions to Groceries.
        </div>
      </AiUpdateScope>
      <Button onClick={() => scope.current?.play()} variant="tertiary">
        Replay the update
      </Button>
    </div>
  );
};

const meta = preview.meta({
  component: UpdatedRegion,
  title: "App/Shared/AI update scope",
});

export const Region = meta.story({});

export const Element = meta.story({ args: { size: "element" } });
