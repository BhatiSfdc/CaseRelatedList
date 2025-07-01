import { LightningElement, wire, track } from 'lwc';
import getFilteredAccounts from '@salesforce/apex/RelatedListController.getFilteredAccounts';
import getFieldValues from '@salesforce/apex/RelatedListController.getFieldValues';

export default class RelatedListView extends LightningElement {
    @track records = [];
    @track filterValues = [];
    @track selectedFilterField = '';
    @track selectedFilterValue = '';

    filterOptions = [
        { label: 'Type', value: 'Type' },
        { label: 'Rating', value: 'Rating' },
        { label: 'Industry', value: 'Industry' }
    ];

    columns = [
        { label: 'Name', fieldName: 'Name', type: 'text' },
        { label: 'Type', fieldName: 'Type', type: 'text' },
        { label: 'Rating', fieldName: 'Rating', type: 'text' },
        { label: 'Industry', fieldName: 'Industry', type: 'text' }
    ];

    @wire(getFilteredAccounts, { filterField: '$selectedFilterField', filterValue: '$selectedFilterValue' })
    wiredAccounts({ error, data }) {
        if (data) {
            this.records = data;
        } else if (error) {
            console.error(error);
        }
    }

    handleFilterFieldChange(event) {
        this.selectedFilterField = event.detail.value;
        this.selectedFilterValue = '';
        this.filterValues = [];
        getFieldValues({ fieldName: this.selectedFilterField })
            .then(data => {
                this.filterValues = [{ label: 'All', value: '' }, ...data.map(value => ({ label: value, value: value }))];
            })
            .catch(error => {
                console.error(error);
            });
    }

    handleFilterValueChange(event) {
        this.selectedFilterValue = event.detail.value;
    }
}