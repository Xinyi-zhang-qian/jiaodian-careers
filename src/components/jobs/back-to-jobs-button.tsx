'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getSavedJobsListState } from '@/lib/jobs-navigation';

export default function BackToJobsButton() {
  const [targetUrl, setTargetUrl] = useState('/jobs');

  useEffect(() => {
    const saved = getSavedJobsListState();
    if (saved?.url) {
      setTargetUrl(saved.url);
    }
  }, []);

  return (
    <Link
      href={targetUrl}
      scroll={false}
      className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-brand transition-colors mb-6"
    >
      <ArrowLeft className="w-4 h-4" />
      返回岗位列表
    </Link>
  );
}
