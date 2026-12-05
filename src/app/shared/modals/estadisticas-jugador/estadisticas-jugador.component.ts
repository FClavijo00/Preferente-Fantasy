import { Component, computed, inject, Input, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { IonIcon } from '@ionic/angular/ion-icon';
import { IonSkeletonText } from '@ionic/angular/ion-skeleton-text';
import { ModalController } from '@ionic/angular/modal-controller';
import { addIcons } from 'ionicons';
import {
  airplane,
  chevronDown,
  closeOutline,
  documentTextOutline,
  football,
  home,
  medkitOutline,
  refreshOutline,
  star,
} from 'ionicons/icons';
import {
  ConceptoPuntos,
  EstadisticasJugador,
  JugadoresService,
  PartidoJugador,
} from '../../../core/services/jugadores-service';
import { AvatarJugadorComponent } from '../../components/avatar-jugador/avatar-jugador.component';
import { ActaPartidoComponent } from '../../components/acta-partido/acta-partido.component';
import { opcionesModalAuto } from '../../../core/utils/modal-auto';

const FORMATO_FECHA = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });

/**
 * Estadísticas de la temporada de un jugador (modal centrado, cssClass "card-modal-center"),
 * con el mismo diseño que el detalle del equipo. Se abre desde el detalle del jugador.
 * Cada partido se despliega para ver el desglose de puntos y abrir el acta.
 *
 *   modalCtrl.create({ component: EstadisticasJugadorComponent, cssClass: 'card-modal-center',
 *                      componentProps: { jugadorId: 186 } })
 */
@Component({
  selector: 'app-estadisticas-jugador',
  templateUrl: './estadisticas-jugador.component.html',
  styleUrls: ['./estadisticas-jugador.component.scss'],
  imports: [IonIcon, IonSkeletonText, DecimalPipe, AvatarJugadorComponent],
})
export class EstadisticasJugadorComponent implements OnInit {
  /** Lo pasa quien abre el modal con componentProps */
  @Input() jugadorId!: number;

  private _jugadoresService = inject(JugadoresService);
  private _modalCtrl = inject(ModalController);

  readonly datos = signal<EstadisticasJugador | null>(null);
  readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  /** Partido desplegado (solo uno a la vez) */
  readonly abierto = signal<number | null>(null);

  /** "Nombre Apellidos" completo (el apodo va aparte) */
  readonly nombreCompleto = computed(() => {
    const d = this.datos();
    return d ? `${d.nombre} ${d.apellidos ?? ''}`.trim() : '';
  });

  constructor() {
    addIcons({ airplane, chevronDown, closeOutline, documentTextOutline, football, home, medkitOutline, refreshOutline, star });
  }

  ngOnInit() {
    this.cargar();
  }

  async cargar() {
    this.estado.set('cargando');
    try {
      const res = await firstValueFrom(this._jugadoresService.getEstadisticasJugador(this.jugadorId));
      this.datos.set(res.data);
      this.estado.set('listo');
    } catch {
      this.estado.set('error');
    }
  }

  alternar(p: PartidoJugador) {
    this.abierto.update((id) => (id === p.partido_id ? null : p.partido_id));
  }

  rival(p: PartidoJugador) {
    return p.en_casa ? p.visitante : p.local;
  }

  /** Marcador como en el calendario: goles del local - goles del visitante */
  marcador(p: PartidoJugador): string {
    return p.goles_local === null || p.goles_visitante === null ? '–' : `${p.goles_local}-${p.goles_visitante}`;
  }

  fecha(p: PartidoJugador): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(p.fecha_local ?? '');
    if (!m) return '';
    return FORMATO_FECHA.format(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  }

  textoResultado(r: PartidoJugador['resultado']): string {
    return r === 'V' ? 'Victoria' : r === 'E' ? 'Empate' : r === 'D' ? 'Derrota' : 'Sin resultado';
  }

  /** Mismo orden que el detalle del jugador: participación, resultado, goles, tarjetas, bonus y destacado */
  desglose(p: PartidoJugador): ConceptoPuntos[] {
    const d = p.desglose;
    if (!d) return [];
    const filas = [d.participacion, d.resultado, ...(d.goles ?? []), ...(d.tarjetas ?? []), ...(d.bonusEquipo ?? []), d.destacado];
    return filas.filter((f): f is ConceptoPuntos => !!f && !!f.concepto);
  }

  signo(puntos: number): string {
    return puntos > 0 ? `+${puntos}` : String(puntos);
  }

  async abrirActa(p: PartidoJugador) {
    if (!p.tiene_acta) return;
    const modal = await this._modalCtrl.create({
      component: ActaPartidoComponent,
      ...opcionesModalAuto(),
      componentProps: { partidoId: p.partido_id },
    });
    await modal.present();
  }

  cerrar() {
    this._modalCtrl.dismiss();
  }
}
