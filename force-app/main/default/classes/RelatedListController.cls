public with sharing class RelatedListController {
    @AuraEnabled(cacheable=true)
    public static List<Account> getFilteredAccounts(String filterField, String filterValue) {
        String query = 'SELECT Id, Name, Type, Rating, Industry FROM Account';
        
        if (String.isNotBlank(filterField) && String.isNotBlank(filterValue)) {
            query += ' WHERE ' + filterField + ' = :filterValue';
        }
        
        return Database.query(query);
    }
    
    @AuraEnabled(cacheable=true)
    public static List<String> getFieldValues(String fieldName) {
        List<Account> accounts = Database.query('SELECT ' + fieldName + ' FROM Account WHERE ' + fieldName + ' != NULL GROUP BY ' + fieldName);
        Set<String> valueSet = new Set<String>();
        for (Account acc : accounts) {
            valueSet.add((String) acc.get(fieldName));
        }
        return new List<String>(valueSet);
    }
}