import { Component, inject, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent,
  IonItem, IonInput, IonTextarea, IonLabel, IonSpinner, IonSelect, IonSelectOption,
  IonSegment, IonSegmentButton, IonGrid, IonRow, IonCol, ModalController
} from '@ionic/angular/standalone';
import {
  EscopoGrupo, FORMAS_PAGAMENTO, Lancamento, LancamentoRequest, Repeticao, STATUS_LANCAMENTO
} from '../../../core/models/lancamento.model';
import { brl, hojeIso } from '../../../core/utils/formato';
import { LancamentoService } from '../../../core/services/lancamento.service';

@Component({
  selector: 'app-lancamento-form',
  standalone: true,
  templateUrl: './lancamento-form.component.html',
  styleUrls: ['./lancamento-form.component.scss'],
  imports: [
    CommonModule, ReactiveFormsModule,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent,
    IonItem, IonInput, IonTextarea, IonLabel, IonSpinner, IonSelect, IonSelectOption,
    IonSegment, IonSegmentButton, IonGrid, IonRow, IonCol
  ]
})
export class LancamentoFormComponent implements OnInit {
  @Input() lancamento: Lancamento | null = null;
  /** Ao editar um lançamento parcelado/recorrente: quais itens do grupo recebem a alteração. */
  @Input() escopo: EscopoGrupo = 'ESTE';

  private fb = inject(FormBuilder);
  private lancamentoService = inject(LancamentoService);
  private modalController = inject(ModalController);

  loading = false;
  errorMessage = '';
  formasPagamento = FORMAS_PAGAMENTO;
  statusOpcoes = STATUS_LANCAMENTO;

  form = this.fb.nonNullable.group({
    descricao: ['', [Validators.required, Validators.maxLength(200)]],
    tipo: ['DESPESA', [Validators.required]],
    categoria: ['', [Validators.maxLength(100)]],
    valor: [0, [Validators.required, Validators.min(0.01)]],
    formaPagamento: [''],
    status: ['PENDENTE', [Validators.required]],
    dataVencimento: [''],
    dataPagamento: [''],
    observacoes: [''],
    repeticao: ['NAO_REPETE' as Repeticao],
    parcelas: [2, [Validators.min(2), Validators.max(48)]]
  });

  get textoEscopo(): string {
    return this.escopo === 'TODOS' ? 'todos os lançamentos do grupo'
      : this.escopo === 'PROXIMOS' ? 'este e os próximos lançamentos do grupo' : 'só este lançamento';
  }

  /** "3x de R$ 2.150,00" */
  get previaParcelas(): string {
    const { valor, parcelas, repeticao } = this.form.getRawValue();
    if (repeticao === 'MENSAL') return `12 lançamentos de ${brl(valor)}, um por mês`;
    if (repeticao !== 'PARCELADO' || !parcelas || parcelas < 2) return '';
    return `${parcelas}x de ${brl(Math.floor((Number(valor) / parcelas) * 100) / 100)} (centavos que sobram vão na 1ª)`;
  }

  get isEdit(): boolean {
    return !!this.lancamento;
  }

  get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    if (this.lancamento) {
      this.form.patchValue({
        descricao: this.lancamento.descricao,
        tipo: this.lancamento.tipo,
        categoria: this.lancamento.categoria ?? '',
        valor: this.lancamento.valor,
        formaPagamento: this.lancamento.formaPagamento ?? '',
        status: this.lancamento.status,
        dataVencimento: this.lancamento.dataVencimento ?? '',
        dataPagamento: this.lancamento.dataPagamento ?? '',
        observacoes: this.lancamento.observacoes ?? ''
      });
    } else {
      this.form.patchValue({ dataVencimento: hojeIso() });
    }
  }

  dismiss(): void {
    this.modalController.dismiss(null, 'cancel');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const raw = this.form.getRawValue();
    const payload: LancamentoRequest = {
      descricao: raw.descricao,
      tipo: raw.tipo as LancamentoRequest['tipo'],
      categoria: raw.categoria || undefined,
      valor: raw.valor,
      formaPagamento: (raw.formaPagamento || undefined) as LancamentoRequest['formaPagamento'],
      status: raw.status as LancamentoRequest['status'],
      dataVencimento: raw.dataVencimento || undefined,
      dataPagamento: raw.dataPagamento || undefined,
      observacoes: raw.observacoes || undefined
    };

    if (!this.isEdit && raw.repeticao !== 'NAO_REPETE') {
      if (!raw.dataVencimento) {
        this.loading = false;
        this.errorMessage = 'Informe a data de vencimento da primeira parcela.';
        return;
      }
      if (raw.repeticao === 'PARCELADO' && (!raw.parcelas || raw.parcelas < 2 || raw.parcelas > 48)) {
        this.loading = false;
        this.errorMessage = 'O parcelamento vai de 2 a 48 parcelas.';
        return;
      }
      payload.repeticao = raw.repeticao;
      payload.parcelas = raw.repeticao === 'PARCELADO' ? raw.parcelas : undefined;
    }

    const request$ = this.isEdit
      ? this.lancamentoService.update(this.lancamento!.id, payload, this.escopo)
      : this.lancamentoService.create(payload);

    request$.subscribe({
      next: (result) => {
        this.loading = false;
        this.modalController.dismiss(result, 'saved');
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Não foi possível salvar o lançamento.';
      }
    });
  }
}
