import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[]a=arr(d.get("values"));long target=num(d.get("target"));Arrays.sort(a);List<Object>out=new ArrayList<>();for(int i=0;i<a.length-3;i++){if(i>0&&a[i]==a[i-1])continue;for(int j=i+1;j<a.length-2;j++){if(j>i+1&&a[j]==a[j-1])continue;int l=j+1,r=a.length-1;while(l<r){long sum=a[i]+a[j]+a[l]+a[r];if(sum==target){out.add(Arrays.asList(a[i],a[j],a[l],a[r]));long lo=a[l],hi=a[r];while(l<r&&a[l]==lo)l++;while(l<r&&a[r]==hi)r--;}else if(sum<target)l++;else r--;}}}return out;
    }
}
