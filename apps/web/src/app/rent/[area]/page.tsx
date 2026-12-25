import { AreaPage, areaMetadata } from "./area-page";

type Props = { params: Promise<{ area: string }> };

export async function generateMetadata({ params }: Props) {
  return areaMetadata((await params).area);
}

export default async function Page({ params }: Props) {
  return <AreaPage areaSlug={(await params).area} />;
}
