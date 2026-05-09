import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'adv-main-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="layout">
      <aside class="sidebar">
        <div class="brand">
          <span class="logo">⚙</span>
          <span class="name">Ness ADV</span>
        </div>
        <nav>
          <a routerLink="/dashboard" routerLinkActive="active">📊 Dashboard</a>
          <a routerLink="/societes" routerLinkActive="active">🏢 Sociétés</a>
          <a routerLink="/missions" routerLinkActive="active">📋 Missions</a>
          <a routerLink="/factures" routerLinkActive="active">🧾 Factures</a>
          <a routerLink="/pva" routerLinkActive="active">📝 PVA</a>
        </nav>
        <div class="user-block">
          <div class="user-info">
            <div class="user-name">{{ user()?.prenom }} {{ user()?.nom }}</div>
            <div class="user-email">{{ user()?.email }}</div>
          </div>
          <button class="logout-btn" (click)="auth.logout()">Déconnexion</button>
        </div>
      </aside>
      <main class="content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .layout { display: flex; height: 100vh; }
    .sidebar {
      width: 240px; background: #1e1e2e; color: #cdd6f4;
      display: flex; flex-direction: column; padding: 20px 0;
    }
    .brand {
      padding: 0 20px 20px; border-bottom: 1px solid #313244;
      display: flex; align-items: center; gap: 12px;
    }
    .logo { font-size: 24px; }
    .name { font-weight: 700; font-size: 18px; }
    nav { flex: 1; padding: 20px 0; display: flex; flex-direction: column; }
    nav a {
      padding: 12px 20px; color: #a6adc8; text-decoration: none;
      transition: all .15s; border-left: 3px solid transparent;
    }
    nav a:hover { background: #313244; color: #cdd6f4; }
    nav a.active {
      background: #313244; color: #cba6f7;
      border-left-color: #cba6f7;
    }
    .user-block { padding: 16px 20px; border-top: 1px solid #313244; }
    .user-name { font-weight: 600; font-size: 13px; }
    .user-email { font-size: 11px; color: #6c7086; margin-bottom: 12px; }
    .logout-btn {
      width: 100%; background: transparent; color: #f38ba8;
      border: 1px solid #f38ba8; padding: 8px;
      border-radius: 4px; cursor: pointer; font-size: 12px;
    }
    .logout-btn:hover { background: #f38ba8; color: #1e1e2e; }
    .content { flex: 1; overflow-y: auto; background: #f5f5f7; padding: 24px; }
  `]
})
export class MainLayoutComponent {
  protected auth = inject(AuthService);
  protected user = this.auth.currentUser;
}
