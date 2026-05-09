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
        path: 'factures',
        loadComponent: () => import('./features/factures/factures-list.component').then(m => m.FacturesListComponent)
      },
      {
        path: 'factures/new',
        loadComponent: () => import('./features/factures/facture-form.component').then(m => m.FactureFormComponent)
      },
      {
        path: 'factures/:id',
        loadComponent: () => import('./features/factures/facture-detail.component').then(m => m.FactureDetailComponent)
      },
      {
        path: 'pva',
        loadComponent: () => import('./features/pva/pva-list.component').then(m => m.PvaListComponent)
      },
      {
        path: 'pva/:id',
        loadComponent: () => import('./features/pva/pva-detail.component').then(m => m.PvaDetailComponent)
      },
      {
        path: 'cra/:id',
        loadComponent: () => import('./features/cra/cra-saisie.component').then(m => m.CraSaisieComponent)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
