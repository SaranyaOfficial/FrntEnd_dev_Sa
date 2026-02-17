import { ChangeDetectionStrategy } from '@angular/compiler';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { BehaviorSubject, catchError, debounceTime, forkJoin, of, Subscription } from 'rxjs';
import { CustomersService } from 'src/app/modules/customers/customers.service';
import { FetchReconcileQuiltStatusService } from 'src/app/shared/services/fetch-reconcile-quilt-status.service'
import { GenericService } from "../../../../../shared/services/generic.service";
@Component({
  selector: 'app-reconsile-modal',
  templateUrl: './reconsile-modal.component.html',
  styleUrls: ['./reconsile-modal.component.scss']
})
export class ReconsileModalComponent implements OnInit {
  private _items$ = new BehaviorSubject<[]>([]);
  @Input() id: number;
  private unsubscribe: Subscription[] = [];
  customerNo: any;
  orderNo: any;
  alltypes: any[] = [];
  isLoading: boolean = false;
  reconcileForm: FormGroup;
  componentAccessFor: any = "edit-order"
  allStatus: any[] = [{ id: 1, name: "CQ28" }];
  updateReconcil: any[] = [];
  reconcileOption: string[] = ['Active', 'Damaged', 'Lost', 'Retired', 'Inactive']
  get items$() {
    return this._items$.asObservable();
  }
  constructor(public modal: NgbActiveModal,
    private spinner: NgxSpinnerService,
    private toastr: ToastrService,
    private fetchReconcileStatusService: FetchReconcileQuiltStatusService,
    private customersService: CustomersService,
    private router: Router,
    private cd: ChangeDetectorRef,
    private fb: FormBuilder,
  private genericService:GenericService,) { }

  ngOnInit(): void {
    this.initForm();
    this.fetchData();
    // this.fetchQuiltTypes();
    // this.getReconcileQuilts();
  }
fetchData() {
        let fetchData = [
        this.genericService.getReconcileQuiltStatuses().pipe(catchError(error => of(error)))]
        if (this.componentAccessFor.includes("edit-order") && +this.id>0) {
          fetchData.push(this.customersService.getQuiltsForReconcile(this.id).pipe(catchError(error => of(error))))
        }
    
        this.isLoading=true;
        forkJoin(fetchData).subscribe({
          next: (results) => {            
            if (results[0]) {
              if (results[0].statusCode === 200) {
                this.alltypes = results[0]?.data;
              }
              else {
                this.alltypes = [];
                if (results[0].message) {
                  this.toastr.error(results[0].message);
                }
              }
            }
            if (results[1]) {
              if (results[1].statusCode === 200) {
                this._items$.next(results[1]?.data?.reconciledQuilts);
                this.customerNo = results[1].data.customerNumber;
                this.orderNo = results[1].data.orderNumber;
                this.enableEditListFields();
                this.isLoading=false;
              }
              else {
                this._items$.next([]);
                if (results[1].message) {
                  this.toastr.error(results[1].message);
                  this.isLoading=false;
                }
              }
            }          
            else{
              this.isLoading=false;
            }
          },
          error: (e:any) => {this.toastr.error(e.message);this.isLoading=false;},
          complete: () => { }
        });
    
      }
  initForm() {
    this.reconcileForm = this.fb.group({
      quiltId: 0,
      quiltSerialNumber: '',
      quiltStatusId: [0, Validators.required],
      quiltStatus: '',
      notes: ''
    });
  }

  // getReconcileQuilts() {
  //   this.spinner.show();

  //   const reconcileQuilts = this.customersService.getQuiltsForReconcile(this.id).subscribe((res) => {
  //     this.spinner.hide();
  //     if (res.statusCode === 200) {
  //       this._items$.next(res?.data?.reconciledQuilts);
  //       this.customerNo = res.data.customerNumber;
  //       this.orderNo = res.data.orderNumber;
  //     }
  //     else {
  //       this.toastr.error(res.message)
  //     }
  //   })
  //   this.unsubscribe.push(reconcileQuilts);
  //   // this.enableEditListFields();
  // }

  quiltStatusChange(event?: any, quilt?: any) {
    quilt.quiltStatusId = event.value;
    quilt.quiltStatus = this.alltypes.find(x => x.id == quilt.quiltStatusId).name;
    let searchQuilt = this.updateReconcil.find(x => x.quiltId == quilt.quiltId);
    if (searchQuilt) {
      //update
      searchQuilt = quilt;
    } else {
      //push object
      this.updateReconcil.push(quilt);
    }

  }
  quiltUpdateNotes(event: any, quilt: any) {
    quilt.notes = event.target.value;
    let searchQuilt = this.updateReconcil.find(x => x.quiltId == quilt.quiltId);
    if (searchQuilt) {
      //update
      searchQuilt = quilt;
    } else {
      //push object
      this.updateReconcil.push(quilt);
    }
  }

  saveChanges() {
    this.addReconcile(this.updateReconcil)
    // return this.modal.close(this);
  }

  addReconcile(newValue: any) {
    this.spinner.show();

    const addReconcile = this.customersService.addReconcile(newValue).subscribe((res: any) => {
      this.spinner.hide();
      if (res.statusCode === 200) {
        if (res?.message) {
          this.toastr.success(res.message);
          this.modal.close(this)
        }
      } else if (res?.message) {
        this.toastr.error(res.message);
      }
    });
    this.unsubscribe.push(addReconcile);
  }

  enableEditListFields() {
    const reconcileForm = this.reconcileForm;
    const { quiltStatus } = reconcileForm.controls;
    reconcileForm.disable();

    quiltStatus.enable();
  }

  // fetchQuiltTypes() {
  //   this.spinner.show();

  //   let apiCalled = false;
  //   const quiltTypesSub = this.fetchReconcileStatusService.reconcileQuiltTypes.subscribe((types) => {
  //     if (types.length || apiCalled) {
  //       this.alltypes = types;
  //       if (this.componentAccessFor === "edit-order") {
  //         this.getReconcileQuilts();
  //       } else {
  //         this.spinner.hide();
  //       }
  //     } else if (!apiCalled) {
  //       apiCalled = true;
  //       this.fetchReconcileStatusService.getQuiltTypes();
  //     }
  //   })
  //   this.unsubscribe.push(quiltTypesSub);
  // }

}
