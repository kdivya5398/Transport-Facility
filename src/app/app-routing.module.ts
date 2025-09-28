import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AddRideComponent } from './components/add-ride/add-ride.component';
import { AvailableRidesComponent } from './components/available-rides/available-rides.component';
import { BookedRidesComponent } from './components/booked-rides/booked-rides.component';

const routes: Routes = [
  {
    path: 'dashboard',
    component: AvailableRidesComponent,
  },
  {
    path: 'add',
    component: AddRideComponent,
  },
  { path: 'booked', component: BookedRidesComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
