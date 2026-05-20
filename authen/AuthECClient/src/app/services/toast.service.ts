import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private counter = 0;
  toasts$ = new Subject<Toast[]>();
  private list: Toast[] = [];

  private push(message: string, type: Toast['type']) {
    const toast: Toast = { id: ++this.counter, message, type };
    this.list = [...this.list, toast];
    this.toasts$.next(this.list);
    setTimeout(() => this.dismiss(toast.id), 3500);
  }

  success(msg: string) { this.push(msg, 'success'); }
  error(msg: string)   { this.push(msg, 'error'); }
  info(msg: string)    { this.push(msg, 'info'); }

  dismiss(id: number) {
    this.list = this.list.filter(t => t.id !== id);
    this.toasts$.next(this.list);
  }
}
