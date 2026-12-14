import { notFound } from 'next/navigation';
import CollegeDirectory from '../college-directory';

export function generateStaticParams() {
  return [{ category: 'vocational' }, { category: 'undergraduate' }];
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (category !== 'vocational' && category !== 'undergraduate') notFound();
  return <CollegeDirectory category={category} />;
}
