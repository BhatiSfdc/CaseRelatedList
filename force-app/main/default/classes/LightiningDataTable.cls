public class LightiningDataTable {
    @AuraEnabled(cacheable=true)
       public static List<Case> getCaseList(){
           return [SELECT Id,CaseNumber,Subject, Origin, Priority, Contact.Name,CreatedDate FROM Case LIMIT 50];
       }
    }
    