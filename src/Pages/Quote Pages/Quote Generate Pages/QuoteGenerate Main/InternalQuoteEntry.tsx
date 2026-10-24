
//  SECOND VERSION

import {   useState } from "react";
import { useCreateInternalMainQuote,
    //  useCreateMaterialQuote, useEditMaterialQuote
     } from "../../../../apiList/Quote Api/Internal_Quote_Api/internalquoteApi";
import { toast } from "../../../../utils/toast";
import { Outlet, useNavigate, useParams } from "react-router-dom";
// import type { AvailableProjetType } from "../../../Department Pages/Logistics Pages/LogisticsShipmentForm";
import { useGetProjects } from "../../../../apiList/projectApi";
import { Button } from "../../../../components/ui/Button";
// import FurnitureForm from "./FurnitureForm";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../components/ui/Select";
import QuoteGenerateList from "../QuoteGenerateList";
// import { useGetLabourRateConfigCategories, useGetSingleLabourCost } from "../../../../apiList/Quote Api/RateConfig Api/labourRateconfigApi";
import { useAuthCheck } from "../../../../Hooks/useAuthCheck";
import StageGuide from "../../../../shared/StageGuide";
import CreateQuoteModal from "./InternalQuote_New_Version/CreateQuoteModal";
// import GlassPartitionTemplate from "../../WorkData_Page/GlassPartitionTemplate";
// import { Label } from "../../../../components/ui/Label";
// import SearchSelectNew from "../../../../components/ui/SearchSelectNew";


// type CoreMaterialRow = {
//     itemName: string;
//     plywoodNos: { quantity: number; thickness: number };
//     laminateNos: { quantity: number; thickness: number };
//     carpenters: number;
//     days: number;
//     profitOnMaterial: number;
//     profitOnLabour: number;
//     rowTotal: number;
//     remarks: string;
//     imageUrl?: string;
//     newImageFile?: string;
//     previewUrl?: string;
// };

type SimpleItemRow = {
    itemName: string;
    description: string;
    quantity: number;
    cost: number;
    rowTotal: number;
};

// type FurnitureBlock = {
//     furnitureName: string;
//     coreMaterials: CoreMaterialRow[];
//     fittingsAndAccessories: SimpleItemRow[];
//     glues: SimpleItemRow[];
//     nonBrandMaterials: SimpleItemRow[];
//     totals: {
//         core: number;
//         fittings: number;
//         glues: number;
//         nbms: number;
//         furnitureTotal: number;
//     };
// };



export const filterValidSimpleRows = (rows: SimpleItemRow[]) => {
    return rows.filter(row =>
        Boolean(row.itemName?.trim()) || Boolean(row.description?.trim())
    );
};


const InternalQuoteEntryMain = () => {
    const navigate = useNavigate()
    const { organizationId } = useParams() as { organizationId: string }
    const { data: projectData = [] } = useGetProjects(organizationId);

    const createMutation = useCreateInternalMainQuote();

    const [formData, setFormData] = useState<{
        mainQuoteName: string;

        quoteType: string;
        quoteCategory: string;
        projectId: string | null;
    }>({
        mainQuoteName: '',
        quoteCategory: 'residential',
        quoteType: "basic",
        projectId: ''
    });





    // const allLabourCategoryOptions = useMemo(() => {
    //     return (allLabourCategory || [])?.map((labour: any) => ({
    //         value: labour._id,
    //         label: labour.name,
    //     }));
    // }, [allLabourCategory]);


    // 3. Effect for Auto-Selection
    // useEffect(() => {
    //     // Only run this if we have options and nothing is currently selected
    //     if (allLabourCategoryOptions.length > 0 && !selectedLabourCategory.categoryId) {
    //         const firstCategory = allLabourCategoryOptions[0];

    //         setSelectedLabourCategory({
    //             categoryId: firstCategory.value, // The _id
    //             categoryName: firstCategory.label // The name
    //         });
    //     }
    // }, [allLabourCategoryOptions, selectedLabourCategory.categoryId]);

    const { role, permission } = useAuthCheck();
    // const canList = role === "owner" || permission?.internalquote?.list;
    const canCreate = role === "owner" || permission?.internalquote?.create;
    // const canDelete = role === "owner" || permission?.internalquote?.delete;
    // const canEdit = role === "owner" || permission?.internalquote?.edit;


    // const projects: AvailableProjetType[] = useMemo(
    //     () =>
    //         projectData?.map((p: any) => ({
    //             _id: p._id,
    //             projectName: p.projectName,
    //         })) || [],
    //     [projectData]
    // );

    // const [filters, setFilters] = useState({
    //     projectId: "",
    //     projectName: "",
    // });

    // const [furnitures, setFurnitures] = useState<FurnitureBlock[]>([]);
    const [isModalOpen, setModalOpen] = useState(false);
    // const [tempFurnitureName, setTempFurnitureName] = useState("");
    // const [editingId, setIsEditingId] = useState<string | null>(null)

    // const [quoteType, setQuoteType] = useState<"single" | "residential" | null>(null)
    // const [editQuoteNo, setEditQuoteNo] = useState<string | null>(null)

    // const handleQuoteType = (type: "single" | "residential" | null) => {
    //     setQuoteType(type)
    // }


    const handleSubmit = async () => {
        if (!formData.mainQuoteName || !formData.projectId || !formData.quoteType) {
            return toast({ title: "Error", description: "Please fill all fields", variant: "destructive" });
        }

        try {
            // if (isEditing && selectedQuoteId) {
            //     await updateMutation.mutateAsync({
            //         organizationId: organizationId, // Get from context/params
            //         projectId: formData.projectId,
            //         id: selectedQuoteId,
            //         mainQuoteName: formData.mainQuoteName, quoteCategory: formData.quoteCategory
            //     });
            //     toast({ title: "Success", description: "Quote updated successfully" });
            // } else {
                const response = await createMutation.mutateAsync({
                    organizationId: organizationId,
                    projectId: formData.projectId,
                    mainQuoteName: formData.mainQuoteName,
                    quoteType: formData.quoteType,
                    quoteCategory: formData.quoteCategory
                });

                console.log("response", response)
                // Navigate using the data._id from backend response
                navigate(`single/${response._id}/${response.quoteType}`);
            // }
            setModalOpen(false);
            resetForm();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const resetForm = () => {
        setFormData({ mainQuoteName: '', quoteCategory: '', quoteType: "", projectId: '' });
        
    };


    // const handleLabourCategory = (selectedId: string | null) => {
    //     const selectedCategory = allLabourCategoryOptions.find((s: any) => s.value === selectedId);

    //     if (selectedCategory) {
    //         setSelectedLabourCategory({
    //             categoryId: selectedCategory.value, // This is the _id
    //             categoryName: selectedCategory.label // This is the name
    //         });
    //     } else {
    //         setSelectedLabourCategory({ categoryId: "", categoryName: "" });
    //     }
    // };


    const isChildRoute = location.pathname.includes("internalquotenew") || location.pathname.includes("single");

    if (isChildRoute) return <Outlet />;


    // console.log("labor cost", labourCost)

    return (
        <div className={`h-full mx-auto max-h-full overflow-hidden`}>


            <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-1 border-b-1 border-[#818283]">
                <div >
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                        <i className="fas fa-file mr-3 text-blue-600" />
                        Internal Quote Entry
                    </h1>

                  
                </div>

                <div className="flex gap-6 items-center ">
                  
                   

                    {canCreate && <Button className="flex items-center" onClick={() => {
                        setModalOpen(true)
                        // setQuoteType("single")
                    }}><i className="fas fa-add mr-1"> </i> Create</Button>}


                    <div className="w-full sm:w-auto flex justify-end sm:block">
                        <StageGuide
                            organizationId={organizationId!}
                            stageName="materialquote"
                        />
                    </div>
                </div>


            </header>



            {/* Modal for Create/Update */}
            {isModalOpen && (
                <CreateQuoteModal
                    isEditing={false}
                    formData={formData}
                    projectsData={projectData}
                    setModalOpen={setModalOpen}
                    setFormData={setFormData}
                    handleSubmit={handleSubmit}
                    isSubmitting={createMutation.isPending}
                />

            )}



            <section className="my-2 h-[100%] ">

                {/* <h1 className="text-2xl text-gray-700  font-semibold">Quote List</h1> */}
                <QuoteGenerateList
                //  setEditQuoteNo={setEditQuoteNo} 
                // setIsEditingId={setIsEditingId}
                //  setFurnitures={setFurnitures} 
                //  setQuoteType={setQuoteType}
                //     setFiltersMain={setFilters}
                     />
            </section>
        </div>
    );
};

export default InternalQuoteEntryMain;