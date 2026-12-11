import { InputField, InputGroup } from "@freenary/ui/components/input-group";
import { defaultIcons } from "@freenary/ui/lib/icon-context";
import { useState } from "react";

import preview from "#.storybook/preview";

const SignUpFields = ({ error }: { error?: string }) => {
  const [name, setName] = useState("Camille");
  const [email, setEmail] = useState("");

  return (
    <InputGroup className="w-80">
      <InputField
        index={0}
        label="Name"
        onChange={setName}
        placeholder="Your name"
        value={name}
      />
      <InputField
        error={error}
        index={1}
        label="Email"
        onChange={setEmail}
        placeholder="you@example.com"
        type="email"
        value={email}
      />
    </InputGroup>
  );
};

const SearchField = () => {
  const [query, setQuery] = useState("");

  return (
    <InputGroup className="w-80">
      <InputField
        icon={defaultIcons.search}
        index={0}
        label="Search transactions"
        labelHidden
        onChange={setQuery}
        placeholder="Search transactions"
        type="search"
        value={query}
      />
    </InputGroup>
  );
};

const meta = preview.meta({
  component: SignUpFields,
  title: "Molecules/Input group",
});

export const Fields = meta.story({});

export const WithError = meta.story({
  args: { error: "Enter an email address" },
});

export const Search = meta.story({ render: () => <SearchField /> });
