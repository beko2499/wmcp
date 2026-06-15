import ConnectionScene from "@/components/status/ConnectionScene";
import { ShaderVariant } from "@/components/ui/shader-context";

export default function SuccessPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  return (
    <>
      <ShaderVariant value={1} intensity={0.5} />
      <ConnectionScene state="success" next={searchParams.next} />
    </>
  );
}
