import ConnectionScene from "@/components/status/ConnectionScene";
import { ShaderVariant } from "@/components/ui/shader-context";

export default function ConnectionErrorPage() {
  return (
    <>
      <ShaderVariant value={1} intensity={0.4} />
      <ConnectionScene state="error" />
    </>
  );
}
