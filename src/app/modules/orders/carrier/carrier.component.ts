import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { BehaviorSubject, debounceTime, Subscription } from 'rxjs';
import { ConfirmActionComponent } from 'src/app/shared/modules/confirm-action/component/confirm-action.component';
import { AuthService } from '../../auth/auth.service';
import { CustomersService } from '../../customers/customers.service';
import { Roles } from 'src/app/shared/roles/rolesVar';
import { DataSharingService } from 'src/app/shared/services/data-sharing.service';

@Component({
  selector: 'carrier',
  templateUrl: './carrier.component.html',
  styleUrls: ['./carrier.component.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
  encapsulation: ViewEncapsulation.None
})
export class CarrierComponent implements OnInit, OnDestroy {
  private _items$ = new BehaviorSubject<[]>([]);
  private unsubscribe: Subscription[] = [];
  public roleEnum = Roles;
  @Input() customerName: string;
  @Input() customerNumber: string;
  tab: string = this.activatedRoute?.snapshot?.queryParams?.tab;
  customerId: number = this.activatedRoute?.snapshot?.params?.id;
  carrierListForm: FormGroup;
  totalCarriers: number;
  pageSizeOptions: number[] = [5, 10];
  isLoading: boolean = false;
  loggedInUserRole: Roles;

  get items$() {
    return this._items$.asObservable();
  }
  SortDescendingOrder: boolean = false;
  sortByColumn: string;

  constructor(
    private customersService: CustomersService,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    private fb: FormBuilder,
    private authService: AuthService,
    private ngbModal: NgbModal,
    private activatedRoute: ActivatedRoute,
    private dataSharingService: DataSharingService,
    private cd:ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.loggedInUserRole = this.authService?.getUserFromLocalStorage()?.data?.roles[0] || "";
    this.initform();
    this.customerName = this.dataSharingService.data['customerName'];
    this.customerNumber = this.dataSharingService.data['customerNumber'];

    if (this.tab === "carrier") {
      this.getAllCarriers();
    }
    this.onSearchByValueChange();
  }

  getSearchByControl() {
    return this.carrierListForm.controls.searchBy as FormControl;
  }

  initform() {
    this.carrierListForm = this.fb.group({
      searchBy: "",
      sortAscendingOrder: "asc",
      sortByColumn: "",
      SortDescendingOrder: false,
      pageNumber: 1,
      pageSize: 10
    })
  }

  getAllCarriers() {
    this.isLoading = true;

    const customerListSub = this.customersService.getAllCarriers(this.carrierListForm.getRawValue(), this.customerId).subscribe((res) => {
      
      

      if (res.statusCode === 200) {
        this._items$.next(res?.data?.carriers);
        this.totalCarriers = res?.data?.totalCount;
      } else {
        this._items$.next([]);
        if (res.message) {
          this.toastr.error(res.message)
        }
      }
      this.isLoading = false;
      this.cd.detectChanges();
    })
    this.unsubscribe.push(customerListSub);
  }

  openConfirmDeleteModal(id: number) {
    const modalRef = this.ngbModal.open(ConfirmActionComponent, {
      size: "md",
      centered: true,
      backdrop: 'static'
    })

    modalRef.result.then(() => {
      this.removeUser(id);
    }).catch((res) => { })
  }

  removeUser(id: number) {
    this.spinner.show();
    const deleteUser = this.customersService.removeCarrier(id)
      .subscribe((res: any) => {
        this.spinner.hide();
        if (res.statusCode === 200) {
          this.getAllCarriers();
          if (res.message) {
            this.toastr.success(res.message);
          }
        } else {
          
          if (res.message) {
            this.toastr.error(res.message);
          }
        }
      }
      );
    this.unsubscribe.push(deleteUser);
  }

  onSearchByValueChange() {
    const { pageNumber, searchBy } = this.carrierListForm.controls;
    const searchByValueSub = searchBy.valueChanges.pipe(debounceTime(2000)).subscribe(() => {
      pageNumber.patchValue(1);
      this.getAllCarriers();
    })
    this.unsubscribe.push(searchByValueSub);
  }

  searchReset() {
    this.carrierListForm.controls.searchBy.patchValue("");
  }

  paginator(event: any) {
    const { pageSize, pageNumber } = this.carrierListForm.controls;
    pageSize.patchValue(event.pageSize);
    pageNumber.patchValue(event.pageIndex + 1);

    this.getAllCarriers();
  }

  ngOnDestroy(): void {
    this.unsubscribe.forEach((sb) => sb.unsubscribe());
  }

  sort(column: string) {

    if (this.sortByColumn === column) {
      this.SortDescendingOrder = !this.SortDescendingOrder;
    }
    else {
      this.sortByColumn = column;
      this.SortDescendingOrder = false;
    }

    this.carrierListForm.patchValue({
      sortByColumn: this.sortByColumn,
      SortDescendingOrder: this.SortDescendingOrder
    });

    this.getAllCarriers();
  }
}
