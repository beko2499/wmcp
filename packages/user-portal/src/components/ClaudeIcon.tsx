import Image from "next/image";

export default function ClaudeIcon({
  size = 24,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src="/claude.jpg"
      alt="Claude"
      width={size}
      height={size}
      className={`rounded-lg object-cover ${className}`}
    />
  );
}
