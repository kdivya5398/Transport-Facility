import { Component } from '@angular/core';
import {
  FormBuilder,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { RideService } from '../../services/ride.service';
import { Ride } from '../../models/ride.model';
import { Router } from '@angular/router';

@Component({
  selector: 'app-add-ride',
  templateUrl: './add-ride.component.html',
  styleUrls: ['./add-ride.component.css'],
})
export class AddRideComponent {
  form = this.fb.group({
    employeeId: ['', Validators.required],
    vehicleType: ['Car', Validators.required],
    vehicleNo: ['', Validators.required],
    vacantSeats: [5, [Validators.required, Validators.min(1)]],
    time: ['', Validators.required],
    pickupPoint: ['', Validators.required],
    destination: ['', Validators.required],
  });

  message = '';

  showModal = false;

  constructor(
    private fb: FormBuilder,
    private rs: RideService,
    private router: Router
  ) {
    this.form.get('vehicleType')?.valueChanges.subscribe((type) => {
      if (type === 'Car') {
        this.form.get('vacantSeats')?.setValue(5, { emitEvent: false });
      } else if (type === 'Bike') {
        this.form.get('vacantSeats')?.setValue(1, { emitEvent: false });
      }
    });
  }

  submit() {
    this.message = '';
    if (this.form.invalid) {
      this.message = 'Please fill mandatory fields.';
      return;
    }
    const v = this.form.value;
    const now = new Date();
    const chosen = new Date(v.time!);
    if (
      !(
        now.getFullYear() === chosen.getFullYear() &&
        now.getMonth() === chosen.getMonth() &&
        now.getDate() === chosen.getDate()
      )
    ) {
      this.message = 'You can add ride only for the current day.';
      this.form.controls['time'].setErrors({ notCurrentDay: true });
      console.log(this.form.controls['time']);
      return;
    }

    const ride: Ride = {
      rideId: '',
      employeeId: v.employeeId!,
      vehicleType: v.vehicleType as 'Car' | 'Bike',
      vehicleNo: v.vehicleNo!,
      vacantSeats: +v.vacantSeats!,
      time: new Date(v.time!).toISOString(),
      pickupPoint: v.pickupPoint!,
      destination: v.destination!,
      bookedBy: [],
    };

    const res = this.rs.addRide(ride);
    if (!res.success) this.message = res.message || 'Failed to add';
    else {
      this.message = '';
      this.showModal = true;
      this.form.reset({ vehicleType: 'Car', vacantSeats: 1 });
    }
  }

  closeModal() {
    this.showModal = false;
    this.router.navigate(['/dashboard']);
  }
}
