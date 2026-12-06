// TODO THis should be a modal dialogue

import { useState } from "react"
import { type ArgRequest, type TaskTypeResponse } from "../../api/data-model/TaskModels";
import { Button, FormControl, InputLabel, MenuItem, Select, TextField } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createTask, getTaskTypes } from "../../api/TaskApi";
import { useAppDispatch } from "../../state/hooks";
import { setAlertContent } from "../../state/alertSlice";

export interface TaskFormProps {
  implant_id?: string,
}

export default (props: TaskFormProps) => {
  const { implant_id } = props;
  const client = useQueryClient();
  const typesQuery = useQuery({queryKey: ["taskTypes"], queryFn: getTaskTypes});
  const dispatch = useAppDispatch();
  
  const [taskType, setTaskType] = useState<TaskTypeResponse|null>(null);
  const [args, setArgs] = useState<ArgRequest[]>([]);

  const createMutation = useMutation({
    mutationFn: createTask,
    onSuccess: () => {
      client.invalidateQueries({queryKey: ["tasks"]});
    },
    onError: (err) => {
      dispatch(setAlertContent({
        alertContent: err.message,
        alertType: "ERROR",
      }));
    },
  });

  const selectTaskType = (id: string) => {
    const found = typesQuery.data?.find(tt => tt.id === id)
    setTaskType(found ? found : null);
    let newArgs: ArgRequest[] = []
    found?.params.forEach(p => {
      console.log(`param: ${JSON.stringify(p)}`);
      newArgs.push({
        param_id: p.id,
        value: null,
      });
    });
    console.log(`New args length: ${newArgs.length}`);
    setArgs(newArgs); // FIXME Appears to not be setting the new args properly?
    console.log(`Args length: ${args.length}`);
  }

  // TODO Handle integer/bool params
  const setArgValue = (idx: number, value: string) => {
    let newArgs: ArgRequest[] = args;
    newArgs[idx].value = value;
    setArgs(newArgs);
  }

  const submit = () => {
    let valid = true;
    if (!taskType) {
      valid = false;
    }

    if (implant_id === undefined) {
      valid = false;
    } else {
      if (valid) {
        createMutation.mutate({
          implant_id,
          tasktype_id: taskType!.id,
          task_args: args,
        })
      }
    }
  }

  return (
    <>
      <FormControl fullWidth>
        <InputLabel id="type-select-label">Type</InputLabel>
        <Select labelId="type-select-label" id="type-select" value={taskType?.name} label="Type" onChange={(evt) => selectTaskType(evt.target.value)}>
          {typesQuery.data?.map(tt => <MenuItem value={tt.id}>{tt.name}</MenuItem>)}
        </Select>
      </FormControl>
      {taskType?.params.forEach((p, idx) => (
        <FormControl fullWidth>
          <InputLabel>{p.name}</InputLabel>
          <TextField value={args[idx].value} onChange={(evt) => setArgValue(idx, evt.target.value)}/>
        </FormControl>
      ))}
      <Button fullWidth variant="contained" onClick={submit}>Create</Button>
    </>
  );
}