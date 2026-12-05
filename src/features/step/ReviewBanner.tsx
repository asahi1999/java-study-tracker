// おかえりの宝箱の易しい解き直し（設計書 9-5、F-BACK-2）。ステップ画面の上の帯と、終えたあとのボタン
import { Link, useNavigate } from 'react-router-dom';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { finishReview } from '@/db/v2/welcome';

export function ReviewBanner() {
  const { now } = useServices();
  const navigate = useNavigate();
  const skip = async () => {
    await finishReview(now().toISOString());
    navigate('/');
  };
  return (
    <p className="flex flex-wrap items-center gap-3 border-b-2 border-line bg-panel px-4 py-2 text-sm shadow-[inset_2px_0_0_rgb(var(--torch))]">
      <span>
        <span className="font-bold text-torch-text">ウォームアップ</span>{' '}
        前にクリアした問題の解き直しです。前に書いたコードはそのまま残ります。
      </span>
      <button type="button" onClick={() => void skip()} className={buttonClass('ghost', 'sm')}>
        飛ばす
      </button>
    </p>
  );
}

/** 解き直しを終えたら、ふだんの「次の1ステップ」に戻る */
export function ReviewDoneActions() {
  return (
    <Link to="/" className={buttonClass('primary', 'md', 'w-full')}>
      ホームへ（次の1ステップ）
    </Link>
  );
}
