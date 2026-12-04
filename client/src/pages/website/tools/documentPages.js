/**
 * Terminal route → document page component, for the public previews at
 * /alatki/dokumenti/<slug> (PublicDocumentPreview). Same components as the Terminal
 * routes in App.js — keep in sync when a document is added.
 */
import AnnualAccountsAdoptionPage from '../../terminal/documents/accounting/AnnualAccountsAdoptionPage';
import AnnualLeaveBonusDecisionPage from '../../terminal/documents/employment/AnnualLeaveBonusDecisionPage';
import AnnualLeaveDecisionPage from '../../terminal/documents/employment/AnnualLeaveDecisionPage';
import BonusDecisionPage from '../../terminal/documents/employment/BonusDecisionPage';
import BonusPaymentPage from '../../terminal/documents/employment/BonusPaymentPage';
import CapitalReductionPage from '../../terminal/documents/centralRegister/CapitalReductionPage';
import CashRegisterMaximumDecisionPage from '../../terminal/documents/accounting/CashRegisterMaximumDecisionPage';
import CompanyChangesPage from '../../terminal/documents/centralRegister/CompanyChangesPage';
import CompanyFormationPage from '../../terminal/documents/centralRegister/CompanyFormationPage';
import ConfirmationOfEmploymentPage from '../../terminal/documents/employment/ConfirmationOfEmploymentPage';
import ConsentForPersonalDataProcessingPage from '../../terminal/documents/personalDataProtection/ConsentForPersonalDataProcessingPage';
import DeathCompensationDecisionPage from '../../terminal/documents/employment/DeathCompensationDecisionPage';
import DebtAssumptionAgreementPage from '../../terminal/documents/contracts/DebtAssumptionAgreementPage';
import DisciplinaryActionPage from '../../terminal/documents/employment/DisciplinaryActionPage';
import DividendPaymentDecisionPage from '../../terminal/documents/accounting/DividendPaymentDecisionPage';
import EmployeeDamagesStatementPage from '../../terminal/documents/employment/EmployeeDamagesStatementPage';
import EmployeeStockPurchasePlanPage from '../../terminal/documents/other/EmployeeStockPurchasePlanPage';
import EmploymentAgreementPage from '../../terminal/documents/employment/EmploymentAgreementPage';
import EmploymentAnnexPage from '../../terminal/documents/employment/EmploymentAnnexPage';
import InvoiceSigningAuthorizationPage from '../../terminal/documents/accounting/InvoiceSigningAuthorizationPage';
import LoanAgreementPage from '../../terminal/documents/contracts/LoanAgreementPage';
import MandatoryBonusPage from '../../terminal/documents/employment/MandatoryBonusPage';
import MasterServicesAgreementPage from '../../terminal/documents/other/MasterServicesAgreementPage';
import MediationAgreementPage from '../../terminal/documents/contracts/MediationAgreementPage';
import NdaPage from '../../terminal/documents/contracts/NdaPage';
import PersonalDataRulebookPage from '../../terminal/documents/rulebooks/PersonalDataRulebookPage';
import PoliticsForDataProtectionPage from '../../terminal/documents/personalDataProtection/PoliticsForDataProtectionPage';
import ProcedureForEstimationPage from '../../terminal/documents/personalDataProtection/ProcedureForEstimationPage';
import RentAgreementPage from '../../terminal/documents/contracts/RentAgreementPage';
import SaasAgreementPage from '../../terminal/documents/contracts/SaasAgreementPage';
import ServicesContractPage from '../../terminal/documents/contracts/ServicesContractPage';
import TerminationAgreementPage from '../../terminal/documents/employment/TerminationAgreementPage';
import TerminationByEmployeeRequestPage from '../../terminal/documents/employment/TerminationByEmployeeRequestPage';
import TerminationDecisionDueToDurationPage from '../../terminal/documents/employment/TerminationDecisionDueToDurationPage';
import TerminationDueToAgeLimitPage from '../../terminal/documents/employment/TerminationDueToAgeLimitPage';
import TerminationDueToFaultPage from '../../terminal/documents/employment/TerminationDueToFaultPage';
import TerminationPersonalReasonsPage from '../../terminal/documents/employment/TerminationPersonalReasonsPage';
import TerminationWarningPage from '../../terminal/documents/employment/TerminationWarningPage';
import UnpaidLeaveDecisionPage from '../../terminal/documents/employment/UnpaidLeaveDecisionPage';
import VehicleSalePurchaseAgreementPage from '../../terminal/documents/obligations/VehicleSalePurchaseAgreementPage';
import WarningBeforeLawsuitPage from '../../terminal/documents/other/WarningBeforeLawsuitPage';
import WarningLetterPage from '../../terminal/documents/employment/WarningLetterPage';
import WriteOffDecisionPage from '../../terminal/documents/accounting/WriteOffDecisionPage';

export const DOCUMENT_PAGES = {
  '/terminal/documents/employment/annual-leave-decision': AnnualLeaveDecisionPage,
  '/terminal/documents/employment/unpaid-leave-decision': UnpaidLeaveDecisionPage,
  '/terminal/documents/employment/disciplinary-action': DisciplinaryActionPage,
  '/terminal/documents/personal-data-protection/consent-for-personal-data-processing': ConsentForPersonalDataProcessingPage,
  '/terminal/documents/personal-data-protection/politics-for-data-protection': PoliticsForDataProtectionPage,
  '/terminal/documents/personal-data-protection/procedure-for-estimation': ProcedureForEstimationPage,
  '/terminal/documents/employment/termination-agreement': TerminationAgreementPage,
  '/terminal/documents/employment/confirmation-of-employment': ConfirmationOfEmploymentPage,
  '/terminal/documents/employment/employment-agreement': EmploymentAgreementPage,
  '/terminal/documents/employment/termination-decision-due-to-duration': TerminationDecisionDueToDurationPage,
  '/terminal/documents/employment/termination-warning': TerminationWarningPage,
  '/terminal/documents/employment/termination-personal-reasons': TerminationPersonalReasonsPage,
  '/terminal/documents/employment/employment-annex': EmploymentAnnexPage,
  '/terminal/documents/employment/warning-letter': WarningLetterPage,
  '/terminal/documents/employment/termination-due-to-fault': TerminationDueToFaultPage,
  '/terminal/documents/employment/termination-by-employee-request': TerminationByEmployeeRequestPage,
  '/terminal/documents/employment/bonus-payment': BonusPaymentPage,
  '/terminal/documents/employment/bonus-decision': BonusDecisionPage,
  '/terminal/documents/employment/annual-leave-bonus-decision': AnnualLeaveBonusDecisionPage,
  '/terminal/documents/employment/employee-damages-statement': EmployeeDamagesStatementPage,
  '/terminal/documents/employment/termination-due-to-age-limit': TerminationDueToAgeLimitPage,
  '/terminal/documents/employment/mandatory-bonus': MandatoryBonusPage,
  '/terminal/documents/employment/death-compensation-decision': DeathCompensationDecisionPage,
  '/terminal/documents/contracts/rent-agreement': RentAgreementPage,
  '/terminal/documents/contracts/nda': NdaPage,
  '/terminal/documents/contracts/mediation-agreement': MediationAgreementPage,
  '/terminal/documents/contracts/debt-assumption-agreement': DebtAssumptionAgreementPage,
  '/terminal/documents/contracts/saas-agreement': SaasAgreementPage,
  '/terminal/documents/contracts/services-contract': ServicesContractPage,
  '/terminal/documents/contracts/loan-agreement': LoanAgreementPage,
  '/terminal/documents/obligations/vehicle-sale-purchase-agreement': VehicleSalePurchaseAgreementPage,
  '/terminal/documents/rulebooks/personal-data-rulebook': PersonalDataRulebookPage,
  '/terminal/documents/accounting/cash-register-maximum-decision': CashRegisterMaximumDecisionPage,
  '/terminal/documents/accounting/invoice-signing-authorization': InvoiceSigningAuthorizationPage,
  '/terminal/documents/accounting/write-off-decision': WriteOffDecisionPage,
  '/terminal/documents/accounting/dividend-payment-decision': DividendPaymentDecisionPage,
  '/terminal/documents/accounting/annual-accounts-adoption': AnnualAccountsAdoptionPage,
  '/terminal/documents/other/employee-stock-purchase-plan': EmployeeStockPurchasePlanPage,
  '/terminal/documents/other/master-services-agreement': MasterServicesAgreementPage,
  '/terminal/documents/other/warning-before-lawsuit': WarningBeforeLawsuitPage,
  '/terminal/documents/central-register/company-changes': CompanyChangesPage,
  '/terminal/documents/central-register/company-formation': CompanyFormationPage,
  '/terminal/documents/central-register/capital-reduction': CapitalReductionPage,
};
