import Image from "next/image";

export default function Logo({
  size = 32,
  withWordmark = true,
}: {
  size?: number;
  withWordmark?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <Image
        src="/logo.png"
        alt="whats-mcp"
        width={size}
        height={size}
        className="drop-shadow-[0_0_8px_rgba(34,227,211,0.45)]"
        priority
      />
      {withWordmark && (
        <span className="font-semibold tracking-tight text-white text-lg">
          whats<span className="text-gradient">-mcp</span>
        </span>
      )}
    </span>
  );
}
