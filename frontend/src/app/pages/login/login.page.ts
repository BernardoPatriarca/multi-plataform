import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AlertController, IonContent, IonButton, IonIcon, IonSpinner, IonCheckbox } from '@ionic/angular/standalone';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink, IonContent, IonButton, IonIcon, IonSpinner, IonCheckbox]
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private alert = inject(AlertController);

  loading = false;
  errorMessage = '';
  mostrarSenha = false;
  manterConectado = true;

  form = this.fb.nonNullable.group({
    login: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  get f() {
    return this.form.controls;
  }

  ionViewWillEnter(): void {
    if (this.authService.isAuthenticated()) this.router.navigate(['/tabs/home'], { replaceUrl: true });
  }

  /** Não há recuperação por e-mail: quem redefine a senha é o administrador. */
  async esqueciSenha(): Promise<void> {
    const a = await this.alert.create({
      header: 'Esqueceu a senha?',
      message: 'Peça ao administrador do Prumo para redefinir sua senha em Usuários. Depois, entre com a senha nova.',
      buttons: ['Entendi']
    });
    await a.present();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.errorMessage = '';
    this.authService.login(this.form.getRawValue(), this.manterConectado).subscribe({
      next: () => {
        this.loading = false;
        this.form.reset();
        this.router.navigate(['/tabs/home'], { replaceUrl: true });
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.status === 0
          ? 'Sem conexão com o servidor. Verifique a internet e tente de novo.'
          : err.error?.message || 'Login ou senha inválidos.';
      }
    });
  }
}
