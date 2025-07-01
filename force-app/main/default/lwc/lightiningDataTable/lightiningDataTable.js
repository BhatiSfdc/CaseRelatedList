import { LightningElement, wire, track} from "lwc";
import { NavigationMixin } from "lightning/navigation";
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getCaseRecordsForSupportUser from "@salesforce/apex/LightiningDataTable.getCaseList";

const DEFAULT_ACTION = [{
   label: "All",
   checked: true,
   name: "all"
}];
const ORIGIN_ACTION = [{
       label: "All",
       checked: true,
       name: "all"
   }
];

const Priority_ACTION = [{
   label: "All",
   checked: true,
   name: "all"
}];

const CONTACT_ACTION = [{
       label: "All",
       checked: true,
       name: "all"
   },
   {
       label: "Set Filter",
       checked: false,
       name: "Set Filter"
   }
];

const SUBJECT_ACTION = [{
       label: "All",
       checked: true,
       name: "all"
   },
   {
       label: "Set Filter",
       checked: false,
       name: "Subject Filter"
   }
];

const DEFAULT_PAGE_SIZE = 10;
const DATE_ACTIONS = [{
       label: "All",
       checked: true,
       name: "all"
   },
   {
       label: "Last 7 Days",
       checked: false,
       name: "last7days"
   },
   {
       label: "This Week",
       checked: false,
       name: "thisweek"
   },
   {
       label: "This Month",
       checked: false,
       name: "thismonth"
   },
   {
       label: "This Quarter",
       checked: false,
       name: "thisquarter"
   },
   {
       label: "This Year",
       checked: false,
       name: "thisyear"
   }
];

export default class LightiningDataTable extends NavigationMixin(LightningElement) {
   @track caseList;
   @track filteredCaseList;
   @track caseStatusAction = [];
   @track productGroupAction = [];
   @track isactionLoaded = false;
   @track productGroupOptions;
   @track portalStatusOptions;
   @track error;
   @track isSpinner = true;
   @track totalRecords;
   @track cardTitle = 'Cases (0)';
   activeFilters = {};
   @track isModalClosed = false;
   @track sortBy;
   @track sortDirection;
   @track activeColumnForModal = null;
   @track displayedRecords = [];
   @track currentPage = 1;
   @track totalPages = 0;
   @track pageSize = DEFAULT_PAGE_SIZE;
   @track totalRecords = 0;
   @track accountSearch;
   @track contactSearch;
   @track subjectSearch;
   @track saveSubject;
   @track recordTypeId;
   @track caseFilterOptionsList;
   @track selectedFilter = 'All';
   @track selectedStatus = 'All';
   @track isFilterModal = false;
   @track filterName;
   @track message;
   @track iscloseMessage = false;
   @track iscaseFilterDelete = false;
   @track listViewFilterList = [];

   @track columns = [{
           label: "Case Number",
           fieldName: "CaseNumber",
           type: "url",
           sortable: true,
           hideDefaultActions: true,
           type: 'button',
           typeAttributes: {
               label: {
                   fieldName: 'CaseNumber'
               },
               name: 'view_case',
               variant: 'base'
           }
       },
       {
           label: "Origin",
           fieldName: "Origin",
           type: "text",
           sortable: true,
           hideDefaultActions: true,
           actions: ORIGIN_ACTION

       },
       {
           label: "Priority",
           fieldName: "Priority",
           type: "text",
           sortable: true,
           hideDefaultActions: true,
           actions: Priority_ACTION
       },
       {
           label: "Subject",
           fieldName: "Subject",
           type: "text",
           sortable: true,
           hideDefaultActions: true,
           actions: SUBJECT_ACTION
       },
       {
           label: "Created Date",
           fieldName: "CreatedDate",
           type: "datetime",
           sortable: true,
           hideDefaultActions: true,
           actions: DATE_ACTIONS
       }
   ];

   @wire(getCaseRecordsForSupportUser) getcases({ error, data }) {
       if (data) {
           this.caseList = data;
           this.filteredCaseList = [...this.caseList];
           this.totalRecords = this.caseList.length;
           this.updatePagination();
           this.cardTitle = `Cases (${this.totalRecords})`;
           this.isSpinner = false;
           const uniquePortalStatuses = new Set();
           const uniquePorductGroup = new Set();
           this.caseList.forEach(caseItem => {
               if (caseItem.Origin) {
                   uniquePortalStatuses.add(caseItem.Origin);
               }
               if (caseItem.Priority) {
                   uniquePorductGroup.add(caseItem.Priority);
               }
           });

           this.portalStatusOptions = Array.from(uniquePortalStatuses).map(status => ({
               label: status,
               checked: false,
               name: status
           }));

           this.productGroupOptions = Array.from(uniquePorductGroup).map(productGroup => ({
               label: productGroup,
               checked: false,
               name: productGroup
           }));
           if (this.filteredCaseList != null) {
               this.filterPicklistValues();
           }
           this.isactionLoaded = true;
       } else if (error) {
           this.error = error;
           this.totalRecords = 0;
           this.cardTitle = 'Cases (0)';
       }
   }


   handleHeaderAction(event) {
       this.isModalClosed = false;
       this.filteredCaseList = this.caseList;
       const actionName = event.detail.action.name;
       const colDef = event.detail.columnDefinition;

       if ((actionName === "Set Filter" && colDef.label === "Contact Name") || (actionName === "Account Filter" && colDef.label === "Account Name") ||
           (actionName === "Subject Filter" && colDef.label === "Subject")) {
           this.isModalClosed = true;
           this.activeColumnForModal = colDef.label;
       } else {
           this.activeColumnForModal = null;
           this.isModalClosed = false;
       }
       if (actionName !== undefined && actionName !== "all" && actionName !== "Account Filter" && actionName !== "Subject Filter" && actionName !== "Set Filter") {
           this.activeFilters[colDef.label] = actionName;
       } else if (actionName === "all") {
           delete this.activeFilters[colDef.label];
           this.updatePagination();
       }
       console.log('JSON.stringify(this.activeFilters)>>>' + JSON.stringify(this.activeFilters));

       this.filteredCaseList = this.applyFilters(this.caseList);
       this.updatePagination();
       this.totalRecords = this.filteredCaseList.length;
       this.cardTitle = `Cases (${this.totalRecords})`;

       const cols = this.columns;
       cols
           .find((col) => col.label === colDef.label)
           .actions.forEach((action) => (action.checked = action.name === actionName));
       this.columns = [...cols];
   }

   applyFilters(caseList) {
       return caseList.filter(record => {
           return Object.keys(this.activeFilters).every(filterLabel => {
               const filterValue = this.activeFilters[filterLabel];
               switch (filterLabel) {
                   case "Origin":
                       return record.Origin === filterValue;
                   case "Priority":
                       return record.Priority === filterValue;
                   case "Created Date":
                       return this.filterByDate(record.CreatedDate, filterValue);
                   case "Contact Name":
                       return record.Contact.Name?.toLowerCase().includes(filterValue.toLowerCase());
                   case "Subject":
                       return record.Subject?.toLowerCase().includes(filterValue.toLowerCase());
                   default:
                       return true;
               }
           });
       });
       this.updatePagination();
   }


   handleGlobalSearch(event) {
       const searchTerm = event.target.value.toLowerCase();
       if (searchTerm) {
           const searchTerms = searchTerm.split(" ").filter((term) => term.trim() !== "");
           this.filteredCaseList = this.caseList.filter((record) => {
               return searchTerms.every((term) => {
                   return Object.keys(record).some((key) => {
                       const fieldValue = record[key];
                       return fieldValue && fieldValue.toString().toLowerCase().includes(term);
                   });
               });
           });
       } else {
           this.filteredCaseList = [...this.caseList];
       }
       this.updatePagination();
       this.totalRecords = this.filteredCaseList.length;
       this.cardTitle = `Cases (${this.totalRecords})`;
   }

   handleContactSearch(event) {
       const searchTerm = event.target.value;
       this.contactSearch = searchTerm;
       if(this.contactSearch){
         this.activeFilters['Contact Name'] = searchTerm;
       }else{
            delete this.activeFilters['Contact Name'];
       }
       this.filteredCaseList = this.applyFilters(this.caseList);
       this.updatePagination();
       this.totalRecords = this.filteredCaseList.length;
       this.cardTitle = `Cases (${this.totalRecords})`;
   }

   handleSubjectSearch(event) {
       const searchTerm = event.target.value;
       this.subjectSearch = searchTerm;
       console.log('this.subjectSearch>> ' +this.subjectSearch);
       if(this.subjectSearch){
        this.activeFilters['Subject'] = searchTerm;
       }else{
           delete this.activeFilters['Subject'];
       }
       this.filteredCaseList = this.applyFilters(this.caseList);
       this.updatePagination();
       this.totalRecords = this.filteredCaseList.length;
       this.cardTitle = `Cases (${this.totalRecords})`;

   }

   filterPicklistValues() {
       this.columns.forEach((column) => {
           if (column.fieldName === "Priority") {
               column.actions = [...Priority_ACTION, ...this.productGroupOptions];
           } else if (column.fieldName === "Origin") {
               column.actions = [...ORIGIN_ACTION, ...this.portalStatusOptions];
           }
       });

       this.columns = [...this.columns];
   }

   filterByDate(recordDate, filterName) {
       const today = new Date();
       const recordDateObj = new Date(recordDate);

       switch (filterName) {
           case "last7days":
               const last7Days = new Date();
               last7Days.setDate(today.getDate() - 7);
               return recordDateObj >= last7Days;
           case "thisweek":
               const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
               return recordDateObj >= startOfWeek;
           case "thismonth":
               const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
               return recordDateObj >= startOfMonth;
           case "thisquarter":
               const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3;
               const startOfQuarter = new Date(today.getFullYear(), quarterStartMonth, 1);
               return recordDateObj >= startOfQuarter;
           case "thisyear":
               const startOfYear = new Date(today.getFullYear(), 0, 1);
               return recordDateObj >= startOfYear;
           case "all":
           default:
               return true;
       }
   }

   handleRowAction(event) {
       this.caseId = event.detail.row.Id;
       this.navigateToCaseDetail();
   }

  

   handleFilterName(event) {
       const searchTerm = event.target.value;
       this.filterName = searchTerm;
   }

   handleRowActionDelete(event) {
       const actionName = event.detail.action.name;
       const row = event.detail.row;
       if (actionName === 'delete') {
           this.deleteCaseFilter(row);
       }
   }


   doSave(event) {
       this.isModalClosed = false;
       this.activeColumnForModal = null;
       this.saveSubject = this.subjectSearch;
   }

   doCancel(event) {
       this.searchTerm = null;
       this.isModalClosed = false;
       this.activeColumnForModal = null;
   }

   doSaveFilter() {
       this.isFilterModal = true;
   }

   deleteFilter() {
       this.iscaseFilterDelete = true;
   }

   cancelFilter() {
       this.isFilterModal = false;
   }

   closeMessage() {
       this.iscloseMessage = false;
   }

   closeDeleteModal() {
       this.iscaseFilterDelete = false;
   }

   get ShowModal() {
       return this.isModalClosed && (this.activeColumnForModal === "Account Name" || this.activeColumnForModal === "Contact Name" || this.activeColumnForModal === "Subject");
   }

   get ShowAccount() {
       return this.isModalClosed && this.activeColumnForModal === "Account Name";
   }

   get ShowContact() {
       return this.isModalClosed && this.activeColumnForModal === "Contact Name";
   }

   get ShowSubject() {
       return this.isModalClosed && this.activeColumnForModal === "Subject";
   }

   get isDeleteButtonDisabled() {
       return this.listViewFilterList.length == 0;
   }

   get isSaveButtonDisabled() {
       if (this.selectedFilter === 'All') {
           return !this.activeFilters || Object.keys(this.activeFilters).length === 0;
       } else {
           return (JSON.stringify(this.activeFilters) === JSON.stringify(this.caseFilters)) || Object.keys(this.activeFilters).length === 0;
       }
   }


   get isSaveFilterButtonDisabled() {
       return !this.filterName || this.filterName.trim() === '';
   }

   /*get isSearchTerm() {
       return this.selectedFilter != 'All';
   }*/

   updatePagination() {
       this.totalPages = Math.ceil(this.filteredCaseList.length / this.pageSize);
       if (this.totalPages > 0 && this.currentPage === 0) {
           this.currentPage = 1;
       }
       if (this.currentPage > this.totalPages) {
           this.currentPage = this.totalPages;
       }
       this.displayedRecords = this.filteredCaseList.slice(
           (this.currentPage - 1) * this.pageSize,
           this.currentPage * this.pageSize
       );
   }

   handleNextPage() {
       if (this.currentPage < this.totalPages) {
           this.currentPage++;
           this.updatePagination();
       }
   }

   handlePreviousPage() {
       if (this.currentPage > 1) {
           this.currentPage--;
           this.updatePagination();
       }
   }

   get isPreviousDisabled() {
       return this.currentPage <= 1;
   }

   get isNextDisabled() {
       return this.currentPage === this.totalPages;
   }

   doSorting(event) {
       this.sortBy = event.detail.fieldName;
       this.sortDirection = event.detail.sortDirection;
       this.sortData(this.sortBy, this.sortDirection);
       this.updatePagination();
   }

   sortData(fieldname, direction) {
       let parseData = JSON.parse(JSON.stringify(this.filteredCaseList));
       let keyValue = (a) => {
           return a[fieldname];
       };
       let isReverse = direction === 'asc' ? 1 : -1;
       parseData.sort((x, y) => {
           x = keyValue(x) ? keyValue(x) : '';
           y = keyValue(y) ? keyValue(y) : '';
           return isReverse * ((x > y) - (y > x));
       });
       this.filteredCaseList = parseData;
   }

   navigateToCaseDetail() {
       this[NavigationMixin.Navigate]({
           type: 'standard__recordPage',
           attributes: {
               recordId: this.caseId,
               objectApiName: 'Case',
               actionName: 'view'
           }
       });
   }

   showToast(title, message, variant) {
       const event = new ShowToastEvent({
           title: title,
           message: message,
           variant: variant,
       });
       this.dispatchEvent(event);
   }

   handleFilterSelection(selectedFilterName) {
       if (!this.listViewFilterList || this.listViewFilterList.length === 0) {
           console.error('No filters available');
           return;
       }

       const selectedListViewFilter = this.listViewFilterList.find(
           filter => filter.Name === selectedFilterName
       );

       if (selectedListViewFilter) {
           const caseFilters = selectedListViewFilter.CaseFilters__c;

           if (caseFilters) {
               this.caseFilters = typeof caseFilters === 'string' ? JSON.parse(caseFilters) : caseFilters;
               this.activeFilters = {
                   ...this.activeFilters,
                   ...this.caseFilters
               };

               console.log('Updated this.activeFilters:', JSON.stringify(this.activeFilters));
           } else {
               console.warn('Selected filter has no CaseFilters__c data');
           }
       } else {
           console.warn('Selected filter not found');
       }
   }
  
   handleResetFilter() {
           this.subjectSearch = '';
           this.activeFilters = {}; // Clear all active filters
           if (Array.isArray(this.columns)) {
               this.columns = this.columns.map(col => {
                   if (Array.isArray(col.actions)) {
                       col.actions.forEach(action => {
                           if (action) {
                               action.checked = action.name === 'all';
                           }
                       });
                   }
                   return col;
               });
           }
       }
}
