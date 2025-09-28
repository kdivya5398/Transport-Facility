import { Component, OnInit } from '@angular/core';
import { RideService } from '../../services/ride.service';
import { Ride } from '../../models/ride.model';

@Component({
  selector: 'app-available-rides',
  templateUrl: './available-rides.component.html',
  styleUrls: ['./available-rides.component.css'],
})
export class AvailableRidesComponent implements OnInit {
  rides: Ride[] = [];
  bookedRides: Ride[] = [];
  vehicleFilter: 'All' | 'Bike' | 'Car' = 'All';
  bookingEmployeeId = '';
  message = '';

  constructor(private rs: RideService) {}

  async ngOnInit() {
    await this.rs.loadInitial();
    this.rs.rides$.subscribe(() => this.applyFilter());
  }

  applyFilter() {
    const today = new Date();
    let list = this.rs.filterRidesForDay(today);
    if (this.vehicleFilter !== 'All')
      list = list.filter((r) => r.vehicleType === this.vehicleFilter);
    this.rides = list;
  }

  showTimeMatch(ride: Ride) {
    const matching = this.rs.getTimeMatchingRides(new Date().toISOString());
    return matching.some((r) => r.rideId === ride.rideId);
  }

  refreshBookedRides() {
    if (!this.bookingEmployeeId) {
      this.bookedRides = [];
      return;
    }
    const today = new Date();
    const allToday = this.rs.filterRidesForDay(today);
    this.bookedRides = allToday.filter((r) =>
      r.bookedBy.includes(this.bookingEmployeeId)
    );
  }

  book(ride: Ride) {
    this.message = '';
    if (!this.bookingEmployeeId) {
      this.message = 'Enter your Employee ID to book.';
      return;
    }

    const res = this.rs.bookRide(ride.rideId, this.bookingEmployeeId);
    if (!res.success) this.message = res.message || 'Booking failed';
    else {
      this.message = 'Booked successfully';
      this.applyFilter();
      this.refreshBookedRides();
      this.rs.bookedRides = this.bookedRides;
    }
  }

  fmt(t: string) {
    return new Date(t).toLocaleString();
  }
}
