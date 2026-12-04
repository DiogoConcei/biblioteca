import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

import styles from './BookViewer.module.scss';

export default function UnsupportedFile() {
  const navigate = useNavigate();

  const handleBack = () => navigate(-1);

  return (
    <div className={styles.unsupported}>
      <p>Formato não suportado ou arquivo não encontrado.</p>
      <button onClick={handleBack}>
        <ChevronLeft size={18} /> Voltar
      </button>
    </div>
  );
}
