-- AlterTable
ALTER TABLE "FoodItem" ADD COLUMN     "addedSugars" DOUBLE PRECISION,
ADD COLUMN     "barcode" TEXT,
ADD COLUMN     "brandName" TEXT,
ADD COLUMN     "calciumPct" DOUBLE PRECISION,
ADD COLUMN     "cholesterolMg" DOUBLE PRECISION,
ADD COLUMN     "dietaryFiber" DOUBLE PRECISION,
ADD COLUMN     "ironPct" DOUBLE PRECISION,
ADD COLUMN     "monounsaturatedFat" DOUBLE PRECISION,
ADD COLUMN     "polyunsaturatedFat" DOUBLE PRECISION,
ADD COLUMN     "potassiumMg" DOUBLE PRECISION,
ADD COLUMN     "saturatedFat" DOUBLE PRECISION,
ADD COLUMN     "servingsPerContainer" DOUBLE PRECISION,
ADD COLUMN     "sodiumMg" DOUBLE PRECISION,
ADD COLUMN     "sugarAlcohols" DOUBLE PRECISION,
ADD COLUMN     "sugars" DOUBLE PRECISION,
ADD COLUMN     "transFat" DOUBLE PRECISION,
ADD COLUMN     "vitaminAPct" DOUBLE PRECISION,
ADD COLUMN     "vitaminCPct" DOUBLE PRECISION,
ADD COLUMN     "vitaminDPct" DOUBLE PRECISION;

-- CreateIndex
CREATE UNIQUE INDEX "FoodItem_barcode_key" ON "FoodItem"("barcode");
