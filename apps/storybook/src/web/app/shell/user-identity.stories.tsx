import preview from "#.storybook/preview";
import { UserIdentity } from "@/app/shell/user-identity";

const meta = preview.meta({
  args: { email: "camille@example.com", name: "Camille Martin" },
  component: UserIdentity,
  decorators: [
    (Story) => (
      <div className="flex w-64 items-center gap-2">
        <Story />
      </div>
    ),
  ],
  title: "App/Shell/User identity",
});

export const Signed = meta.story({});

export const LongName = meta.story({
  args: {
    email: "marie-antoinette.de-la-fontaine@a-very-long-domain.example.com",
    name: "Marie-Antoinette de La Fontaine-Beaumarchais",
  },
});

export const Pending = meta.story({ args: { isPending: true } });
