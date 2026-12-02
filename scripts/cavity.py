# -*- coding: utf-8 -*-
import os
project = oDesktop.NewProject()
project.InsertDesign("HFSS", "Cavity", "Eigenmode", "")
design = project.SetActiveDesign("Cavity")
editor = design.SetActiveEditor("3D Modeler")
editor.SetModelUnits(["NAME:Units Parameter", "Units:=", "mm", "Rescale:=", False])
editor.CreateBox(["NAME:BoxParameters","XPosition:=","0mm","YPosition:=","0mm","ZPosition:=","0mm","XSize:=","30mm","YSize:=","10mm","ZSize:=","40mm"], ["NAME:Attributes","Name:=","Vacuum","MaterialValue:=",'"vacuum"',"SolveInside:=",True])
setup = design.GetModule("AnalysisSetup")
setup.InsertSetup("HfssEigen", ["NAME:Resonance","MinimumFrequency:=","4GHz","NumModes:=",1,"MaxDeltaFreq:=",0.2,"MaximumPasses:=",10,"MinimumPasses:=",2,"MinimumConvergedPasses:=",2])
project.SaveAs(os.path.join(OUT,"Cavity.aedt"),True)
design.Analyze("Resonance")
design.GetModule("Solutions").ExportEigenmodes("Resonance : LastAdaptive","",os.path.join(OUT,"modes.eig"))
project.Save()
