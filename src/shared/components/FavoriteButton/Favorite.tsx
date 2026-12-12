import { Bookmark, BookmarkCheck } from 'lucide-react';

import useAction from '@/shared/hooks/useAction';
import styles from './Favorite.module.scss';

export default function Favorite({ isFavorite }: { isFavorite: boolean }) {
  const { favoriteSerie } = useAction();

  return (
    <button className={styles.favorite} onClick={() => favoriteSerie(isFavorite)}>
      {isFavorite ? <BookmarkCheck /> : <Bookmark />}
    </button>
  );
}
