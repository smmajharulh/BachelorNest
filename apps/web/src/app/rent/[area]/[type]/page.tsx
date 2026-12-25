import { AreaPage, areaMetadata } from "../area-page";

type Props = { params: Promise<{ area: string; type: string }> };

export async function generateMetadata({ params }: Props) {
  const { area, type } = await params;
  return areaMetadata(area, type);
}

export default async function Page({ params }: Props) {
  const { area, type } = await params;
  return <AreaPage areaSlug={area} typeSlug={type} />;
}
