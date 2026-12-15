import { Component, inject, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent,
  IonItem, IonInput, IonToggle, IonLabel, IonSpinner, IonSelect, IonSelectOption, ModalController
} from '@ionic/angular/standalone';
import { PAPEIS, Papel, Usuario, UsuarioRequest } from '../../../core/models/usuario.model';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioService } from '../../../core/services/usuario.service';

@Component({
  selector: 'app-usuario-form',
  standalone: true,
  templateUrl: './usuario-form.component.html',
  styleUrls: ['./usuario-form.component.scss'],
  imports: [
    CommonModule, ReactiveFormsModule,
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent,
    IonItem, IonInput, IonToggle, IonLabel, IonSpinner, IonSelect, IonSelectOption
  ]
})
export class UsuarioFormComponent implements OnInit {
  @Input() usuario: Usuario | null = null;

  private fb = inject(FormBuilder);
  private usuarioService = inject(UsuarioService);
  private modalController = inject(ModalController);

  private auth = inject(AuthService);

  readonly papeis = PAPEIS;
  loading = false;
  errorMessage = '';

  form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    login: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.email]],
    password: ['', [
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    ]],
    ativo: [true],
    papel: ['OPERADOR' as Papel]
  });


  get isEdit(): boolean {
    return !!this.usuario;
  }

  /** O próprio administrador não se rebaixa nem se desativa por aqui (o backend também barra o último admin). */
  get ehVoceMesmo(): boolean {
    return !!this.usuario && this.usuario.id === this.auth.currentUser()?.id;
  }

  get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    if (this.usuario) {
      this.form.patchValue({
        nome: this.usuario.nome,
        login: this.usuario.login,
        email: this.usuario.email ?? '',
        ativo: this.usuario.ativo,
        papel: this.usuario.papel ?? 'OPERADOR'
      });
      if (this.ehVoceMesmo) {
        this.form.controls.papel.disable();
        this.form.controls.ativo.disable();
      }
    } else {
      this.form.controls.password.addValidators(Validators.required);
      this.form.controls.password.updateValueAndValidity();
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
    const payload: UsuarioRequest = {
      nome: raw.nome,
      login: raw.login,
      email: raw.email || undefined,
      ativo: raw.ativo,
      papel: raw.papel,
      password: raw.password || undefined
    };

    const request$ = this.isEdit
      ? this.usuarioService.update(this.usuario!.id, payload)
      : this.usuarioService.create(payload);

    request$.subscribe({
      next: (result) => {
        this.loading = false;
        this.modalController.dismiss(result, 'saved');
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Não foi possível salvar o usuário.';
      }
    });
  }
}
