import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

@Service()
export class FormacionesService {

    private http = inject(HttpClient);
    private apiUrl = `${environment.apiBaseURL}/formaciones`;

    /**
     * Formaciones de la alineación de la jornada. Con `onceIdeal`, también las exclusivas
     * del 11 ideal (2-4-4 y 3-3-4), que no se pueden usar en las alineaciones de los usuarios.
     */
    getFormaciones(onceIdeal = false) {
        return this.http.get(`${this.apiUrl}/getFormaciones`, {
            params: onceIdeal ? { once_ideal: '1' } : {},
        });
    }

}
