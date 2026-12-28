import VisitCounter from './visit-counter';

export default function Footer() {
  return (
    <footer className="border-t border-border mt-16 py-8 text-center text-sm text-text-secondary">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <p>交点 Careers — 让交叉背景，找到适合的位置</p>
        <p className="mt-2 text-xs text-text-secondary/70">
          信息来源：招聘单位官网、政府公告与公开招聘平台 · 申请前请以原页面为准
        </p>
        <VisitCounter />
      </div>
    </footer>
  );
}
