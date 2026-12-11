import {
  Accordion,
  AccordionContent,
  AccordionGroup,
  AccordionItem,
  AccordionTrigger,
} from "@freenary/ui/components/accordion";

import preview from "#.storybook/preview";

const questions = [
  {
    answer:
      "Your data stays on the server you run. Nothing leaves it unless you connect a bank.",
    question: "Where is my data stored?",
    value: "storage",
  },
  {
    answer:
      "Freenary syncs connected banks every few hours, and when you press Sync.",
    question: "How often do accounts sync?",
    value: "sync",
  },
  {
    answer:
      "Yes. Import a CSV export from your bank, or add transactions by hand.",
    question: "Can I use it without a bank connection?",
    value: "manual",
  },
];

const meta = preview.meta({
  component: Accordion,
  decorators: [
    (Story) => (
      <div className="w-112">
        <Story />
      </div>
    ),
  ],
  title: "Molecules/Accordion",
});

export const Single = meta.story({
  render: () => (
    <Accordion collapsible defaultValue="storage" type="single">
      {questions.map(({ answer, question, value }) => (
        <AccordionItem key={value} value={value}>
          <AccordionTrigger>{question}</AccordionTrigger>
          <AccordionContent>{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  ),
});

export const Multiple = meta.story({
  render: () => (
    <Accordion defaultValue={["storage", "sync"]} type="multiple">
      {questions.map(({ answer, question, value }) => (
        <AccordionItem highlight="trigger" key={value} value={value}>
          <AccordionTrigger>{question}</AccordionTrigger>
          <AccordionContent>{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  ),
});

export const Group = meta.story({
  render: () => (
    <AccordionGroup collapsible type="single">
      {questions.map(({ answer, question, value }) => (
        <AccordionItem key={value} value={value}>
          <AccordionTrigger>{question}</AccordionTrigger>
          <AccordionContent>{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </AccordionGroup>
  ),
});
