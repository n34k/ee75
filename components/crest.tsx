import Image from "next/image";
import crest from "@/public/images/crest.png";

export function Crest({ height, alt = "" }: { height: number; alt?: string }) {
  const width = Math.round((height * crest.width) / crest.height);
  return <Image src={crest} alt={alt} width={width} height={height} className="crest" style={{ height }} />;
}
