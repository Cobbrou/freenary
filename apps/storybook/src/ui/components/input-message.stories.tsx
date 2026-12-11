import { InputMessage } from "@freenary/ui/components/input-message";
import { useState } from "react";
import { fn } from "storybook/test";

import preview from "#.storybook/preview";

const Composer = ({
  disabled,
  initial,
  status,
  suggestions,
}: {
  disabled?: boolean;
  initial: string;
  status?: "idle" | "streaming";
  suggestions?: string[];
}) => {
  const [question, setQuestion] = useState(initial);

  return (
    <div className="w-144">
      <InputMessage
        disabled={disabled}
        onSend={() => setQuestion("")}
        onStop={fn()}
        onValueChange={setQuestion}
        placeholder="Ask about your money"
        sendLabel="Send"
        status={status}
        stopLabel="Stop"
        suggestions={suggestions}
        value={question}
      />
    </div>
  );
};

const meta = preview.meta({
  args: { initial: "" },
  component: Composer,
  title: "Organisms/Message input",
});

export const Empty = meta.story({});

export const Typed = meta.story({
  args: { initial: "How much did I spend on restaurants this year?" },
});

export const Streaming = meta.story({
  args: { initial: "", status: "streaming" },
});

export const WithSuggestions = meta.story({
  args: {
    suggestions: [
      "What are my biggest subscriptions?",
      "Am I on track with my budget?",
    ],
  },
});

export const Disabled = meta.story({ args: { disabled: true } });
