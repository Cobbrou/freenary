import preview from "#.storybook/preview";
import { AssistantEmptyState } from "@/pages/assistant/ui/assistant-empty-state";

const meta = preview.meta({
  args: { avatarState: "idle", userName: "Camille" },
  component: AssistantEmptyState,
  decorators: [
    (Story) => (
      <div className="h-96 w-176">
        <Story />
      </div>
    ),
  ],
  title: "App/Pages/Assistant/Assistant empty state",
});

export const Default = meta.story({});

export const LongName = meta.story({
  args: { userName: "Marie-Antoinette de La Fontaine" },
});
