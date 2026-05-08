import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    loadComponent: () => import('./shared/layouts/main-layout.component').then(m => m.MainLayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'societes',
        loadComponent: () => import('./features/societes/societes-list.component').then(m => m.SocietesListComponent)
      },
      {
        path: 'missions',
        loadComponent: () => import('./features/missions/missions-list.component').then(m => m.MissionsListComponent)
      },
      {
        path: 'cra/:id',
        loadComponent: () => import('./features/cra/cra-saisie.component').then(m => m.CraSaisieComponent)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
