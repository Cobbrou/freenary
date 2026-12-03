import { InputField, InputGroup } from "@freenary/ui/components/input-group";
import { useIcon } from "@freenary/ui/lib/icon-context";

interface SearchInputProps {
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}

export const SearchInput = ({
  onChange,
  placeholder,
  value,
}: SearchInputProps) => {
  const SearchIcon = useIcon("search");

  return (
    <InputGroup className="w-full">
      <InputField
        icon={SearchIcon}
        index={0}
        label={placeholder}
        labelHidden
        onChange={onChange}
        placeholder={placeholder}
        type="search"
        value={value}
      />
    </InputGroup>
  );
};
