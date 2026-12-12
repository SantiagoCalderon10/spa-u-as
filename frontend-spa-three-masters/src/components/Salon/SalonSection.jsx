import { useConfiguracion } from '../../context/ConfiguracionContext';
import { estiloFoto } from '../../utils/imagenes';
import styles from './SalonSection.module.css';

export default function SalonSection() {
  const { contenido } = useConfiguracion();
  const { salon } = contenido;

  return (
    <section id="salon" className={styles.section} aria-labelledby="salon-title">
      <div className={styles.container}>
        <div
          className={styles.photo}
          style={estiloFoto(contenido.imagenes.salon)}
          role="img"
          aria-label={salon.fotoAlt}
        />

        <div className={styles.text}>
          <p className={styles.eyebrow}>{salon.antetitulo}</p>
          <h2 id="salon-title" className={styles.title}>{salon.titulo}</h2>
          <p className={styles.description}>{salon.descripcion}</p>
        </div>
      </div>
    </section>
  );
}
